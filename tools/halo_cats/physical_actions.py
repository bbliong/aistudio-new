"""Blocking in Popo's armature space. Local shot frames are at 24 fps."""
from math import radians
from mathutils import Matrix, Vector
from study_actions import Pose, OPEN, IN


class Shot(Pose):
    def frame(self, t):
        return t

    def body_at(self, t, x=0, h=-.035, bow=0, lean=0, twist=0, back=0):
        self.body(t, x, h, lean, twist, bow)
        self.move(t, "Hips", x, h, -back)

    def paw(self, t, side, mix, wrist, direction, close=.5):
        # Convert the desired wrist in armature coordinates into the local
        # axes of the IK controller. Root stays at its rest transform.
        name = "IK_Hand"+side
        rest = self.b[name].bone.matrix_local
        ori = rest.to_3x3()
        delta = ori.col[1].rotation_difference(Vector(direction).normalized())
        rot = ori.transposed() @ delta.to_matrix() @ ori
        self.key(t, name, "rotation_euler", rot.to_euler("XYZ"))
        self.key(t, name, "location", rest.inverted() @ Vector(wrist))
        self.key(t, name, "IK", mix)
        self.key(t, "Hand"+side, "Genggam", close)
        self.key(t, "Hand"+side, "Buka", max(0, .65-close))
        self.move(t, "Pole_Elbow"+side, .23 if side == ".L" else -.23, -.19, .48)

    def carry(self, t, mix, center, gap, depth, grip=.65):
        x, y, z = center
        for side, sign in ((".L", 1), (".R", -1)):
            self.paw(t, side, mix, (x+sign*gap, y+depth, z),
                     (-sign*.146, -1, -.08) if gap>.3 else (-sign*.34, -.85, -.45), grip)

    def steps(self, start, x, stride=.22):
        # Four alternating contacts. Land the last foot beside the first.
        for side, first in ((".L", True), (".R", False)):
            pos = x
            self.foot(start, side, pos)
            for i in range(4):
                if (i % 2 == 0) != first:
                    continue
                t = start + 8*i
                goal = x + min(i+1, 3)*stride
                self.foot(t, side, pos)
                self.foot(t+4, side, (pos+goal)*.5, .13, .065, 9 if first else -8)
                self.foot(t+8, side, goal)
                pos = goal


def leap(p, prop):
    up = (118, 14, -12, -15, 4, "Buka", .92)
    for t,x,h,bow,lean in [(1,-.42,-.04,0,0),(7,-.43,-.06,5,5),(12,-.48,-.235,22,8),
                           (15,-.38,-.025,4,-8),(18,-.18,.42,-5,-10),(21,.04,.56,-8,-6),
                           (24,.25,.42,-3,-3),(26,.4,.036,3,0),(27,.44,-.035,4,1),(30,.49,-.225,19,-6),
                           (35,.43,-.025,-2,0),(41,.44,-.052,3,2),(48,.44,-.035,0,0)]:
        p.body_at(t,x,h,bow,lean)
    for side, sign in ((".L",1),(".R",-1)):
        for t,dx,h,f,r in [(1,-.42,0,0,0),(15,-.42,0,0,0),(17,-.29,.39,.09,8),
                          (21,.04+sign*.19,.78,.19*sign,sign*21),(24,.26+sign*.12,.55,.08*sign,sign*9),
                          (27,.44,0,0,0),(48,.44,0,0,0)]:
            p.foot(t,side,dx,h,f,r)
    p.arms(1); p.arms(12,(29,4,27,-6),(28,8,24,-8))
    p.arms(17,OPEN,OPEN); p.arms(21,up,(105,14,-12,-12,6,"Buka"))
    p.arms(27,OPEN,OPEN); p.arms(31,IN,IN); p.arms(38); p.arms(48)
    for t,nod,turn,tilt in [(1,0,-8,0),(8,-9,13,-3),(12,-14,14,0),(20,-6,8,-4),
                            (25,14,4,0),(30,-5,0,4),(36,-5,-16,2),(48,1,-22,0)]:
        p.head(t,nod,turn,tilt)
    p.eyes(1,-32);p.eyes(5,72,67,brow=12);p.eyes(12,62,62,top=.3)
    p.eyes(17,smile=1);p.eyes(21,smile=1);p.eyes(24,34,-76)
    p.eyes(28,smile=1);p.eyes(31,smile=1);p.eyes(36,-45,18,brow=14);p.eyes(48,-30)
    p.mouth((1,0),(12,0),(18,.78),(23,.75),(28,.04),(37,.45),(48,.1))
    p.overlap(48,[(1,4,0),(12,-18,17),(17,18,-12),(23,11,2),(28,-23,17),(34,13,-6),(48,2,0)])


def pickup(p, prop):
    for t,x,h,bow,lean in [(1,0,-.03,0,0),(8,-.03,-.045,6,6),(15,-.115,-.21,21,14),
                           (22,-.13,-.385,39,16),(27,-.135,-.397,40,16),
                           (32,-.125,-.252,26,11),(41,-.035,-.038,4,4),(48,0,-.055,1,0),
                           (55,0,-.033,-3,0),(66,0,-.04,0,0)]:
        p.body_at(t,x,h,bow,lean)
    p.arms(1);p.arms(13,(39,6,10,-8),IN);p.arms(24,OPEN,IN)
    p.arms(35,(39,6,4,-12),IN);p.arms(48,(),IN);p.arms(66,(),IN)
    # The star rests on two points. Close the hand before lifting it.
    for t,mix,x,y,z,grip in [(1,0,-.74,-.592,.184,0),(10,0,-.74,-.592,.184,0),
                             (17,.75,-.74,-.592,.184,.08),(22,1,-.74,-.592,.184,.23),
                             (27,1,-.74,-.592,.184,.93),(32,1,-.75,-.69,.48,.91),
                             (41,1,-.83,-.66,1.18,.88),(48,1,-.88,-.59,1.44,.87),
                             (54,1,-.87,-.53,1.58,.88),(60,1,-.87,-.53,1.52,.87),
                             (66,1,-.87,-.53,1.54,.87)]:
        prop(t,(x,y,z))
        p.paw(t,".R",mix,(x+.128,y+.116,z+.144),(-.49,-.61,-.62),grip)
    for t,nod,turn,tilt in [(1,0,-10,0),(10,19,-34,3),(22,-10,-16,4),(29,-11,-16,2),
                            (42,12,-35,0),(51,5,-41,6),(58,-2,-25,3),(66,2,-21,1)]:
        p.head(t,nod,turn,tilt)
    p.eyes(1,0);p.eyes(5,-74,-95,brow=14);p.eyes(19,-58,-75)
    p.eyes(26,-52,-64,top=.33);p.eyes(33,-55,-70);p.eyes(48,-72,-60,brow=18)
    p.eyes(54,smile=1);p.eyes(58,smile=1);p.eyes(62,-20,5)
    p.mouth((1,0),(8,.28),(16,0),(31,0),(46,.36),(55,.67),(66,.14))
    p.overlap(66,[(1,-3,0),(12,9,3),(25,-21,9),(36,13,-6),(49,-8,5),(66,7,1)])


def catch(p, prop):
    p.steps(32,-.35)
    walk = [(32,-.35,-.058),(36,-.34,-.032),(40,-.25,-.09),(44,-.13,-.05),
            (48,-.02,-.094),(52,.09,-.047),(56,.21,-.086),(60,.31,-.035),(64,.31,-.06)]
    for t,x,h,bow in [(1,-.35,-.04,0),(10,-.36,-.105,7),(16,-.355,-.07,4),
                      (20,-.35,-.135,-5),(25,-.38,-.075,-3),
                      *((t,x,h,-1) for t,x,h in walk),(69,.31,-.035,0),(76,.31,-.045,0)]:
        p.body_at(t,x,h,bow)
    p.arms(1);p.arms(10,OPEN,OPEN);p.arms(16,IN,IN);p.arms(76,IN,IN)
    for t,mix,y,z,gap in [(1,0,-4.45,.45,.65),(6,0,-3.1,1.19,.65),(10,.35,-2.05,1.46,.56),
                           (14,1,-1.05,1.35,.415),(16,1,-.737,1.26,.399),
                           (20,1,-.625,1.08,.391),(25,1,-.657,1.173,.391)]:
        prop(t,(-.35,y,z))
        p.carry(t,mix,(-.35,max(y,-.737),z),gap,.129,.1 if t<16 else .76)
    for t,x,h in walk+[(69,.31,-.035),(76,.31,-.045)]:
        c=(x,-.671,1.222+h)
        prop(t,c);p.carry(t,1,c,.408,.105,.78)
    p.head(1,2,-18);p.head(9,-9,7);p.head(16,4,0);p.head(21,12,-3)
    p.head(28,9,-6);p.head(35,-4,19);p.head(58,-1,18);p.head(68,0,-17,-4);p.head(76,0,-14)
    p.eyes(1,-20);p.eyes(6,48,19,brow=16);p.eyes(14,12,-56)
    p.eyes(19,smile=1);p.eyes(22,smile=1);p.eyes(26,1,-89);p.eyes(32,78,5,brow=11)
    p.eyes(59,64,1);p.eyes(65,-52,3);p.eyes(70,smile=1);p.eyes(76,smile=1)
    p.mouth((1,0),(10,.52),(16,0),(22,.12),(29,.44),(40,.12),(60,.2),(72,.61),(76,.45))
    p.overlap(76,[(1,2,0),(10,-14,8),(17,8,-8),(21,-16,12),(30,9,1),(44,-12,3),
                  (52,10,-3),(61,-12,4),(69,12,-3),(76,3,0)])

def chair(p, prop):
    # Facing out, brace on either edge and spring backwards onto the seat.
    prop(1,(0,.765,0))
    for t,h,bow,back in [(1,-.032,0,0),(10,-.07,5,0),(18,-.199,18,.06),(21,-.025,4,.06),
                         (26,.49,-8,.31),(29,.414,3,.47),(32,.268,14,.5),(37,.32,0,.5),
                         (46,.294,-3,.5),(53,.302,3,.465),(57,.31,12,.375),(60,.405,5,.21),
                         (65,-.026,2,-.02),(68,-.189,19,-.065),(74,-.027,-3,-.06),(80,-.045,0,-.06)]:
        p.body_at(t,0,h,bow,back=back)
    for side,s in ((".L",1),(".R",-1)):
        for t,h,f in [(1,0,0),(21,0,0),(23,.3,-.045),(24,.433,-.065),(27,.65,-.07),(31,.572,-.062),
                      (37,.535,-.08),(44,.59 if s>0 else .537,-.064),(51,.54,-.07),
                      (56,.56,-.014),(60,.505,.087),(63,.267,.11),(65,0,.06),(80,0,.06)]:
            p.foot(t,side,s*.038 if h else 0,h,f)
        for t,mix,y,z in [(1,0,.16,.94),(11,.3,.17,.94),(17,1,.185,.952),(20,1,.185,.952),(22,.4,.185,1.12),
                          (26,0,.254,1.37),(32,.86,.25,1.205),(36,.84,.25,1.228),(42,0,.25,1.23),
                          (48,0,.25,1.23),(54,.76,.22,1.2),(58,.5,.19,1.22),(62,0,.15,1.12)]:
            p.paw(t,side,mix,(s*.54,y,z),(s*.18,.23,-.94),.05)
    p.arms(1);p.arms(12,(29,0,19,0),(32,2,20,0));p.arms(26,(43,3,5,-7),(45,3,5,-7));p.arms(35)
    p.arms(42,IN,IN);p.arms(49,IN,IN);p.arms(59,OPEN,OPEN);p.arms(65,OPEN,OPEN);p.arms(74);p.arms(80)
    for t,nod,turn,tilt in [(1,0,-9,0),(10,9,-58,3),(19,-7,-15,3),(27,-6,-4,0),(32,-2,0,1),
                            (38,-4,-18,-2),(46,-6,-17,5),(55,6,-8,0),(61,-9,6,0),(68,-6,1,0),(80,0,-21,0)]:
        p.head(t,nod,turn,tilt)
    p.eyes(1,-12);p.eyes(5,-92,-73);p.eyes(17,-75,-72);p.eyes(24,1,29)
    p.eyes(30,smile=1);p.eyes(35,smile=1);p.eyes(40,-18,0,brow=11)
    p.eyes(48,-19,0,low=.19);p.eyes(54,22,-84);p.eyes(62,14,-72)
    p.eyes(67,smile=1);p.eyes(70,smile=1);p.eyes(75,-20,0)
    p.mouth((1,0),(16,0),(25,.56),(32,.08),(41,.51),(50,.21),(57,0),(62,.4),(68,.03),(77,.47),(80,.25))
    p.overlap(80,[(1,5,1),(17,-8,6),(26,11,-10),(32,-13,9),(42,6,2),(56,-7,5),(62,14,-8),(68,-14,10),(80,0,0)])
    # Sweep the tail around the seat instead of through the backrest.
    for t,z in [(1,29),(17,33),(26,37),(32,43),(42,44),(56,38),(62,36),(66,30),(68,30),(80,22)]:
        rest = p.b["Tail.01"].bone.matrix_local.to_3x3()
        turn = Matrix.Rotation(radians(z+17),3,"Z")
        p.key(t,"Tail.01","rotation_euler",(rest.transposed() @ turn @ rest).to_euler())


def cradle(p, prop):
    p.steps(36,-.33)
    beats=[
        # time, lateral travel, hip offset, bow, lift, assist
        (1,-.33,-.039,1,0,0),(8,-.33,-.07,9,0,0),(15,-.33,-.273,22,0,.68),
        (20,-.33,-.339,23,0,1),(24,-.33,-.353,22,0,1),
        (28,-.33,-.205,12,.24,1),(34,-.33,-.03,-5,.569,1),
        (36,-.33,-.06,-5,.54,1),(40,-.32,-.034,-4,.566,1),(44,-.23,-.095,-3,.505,1),
        (48,-.11,-.045,-4,.555,1),(52,0,-.096,-3,.504,1),(56,.11,-.046,-4,.554,1),
        (60,.216,-.091,-3,.509,1),(64,.33,-.038,-5,.562,1),(68,.33,-.071,-4,.529,1),
        (74,.33,-.042,-5,.558,1),(79,.33,-.195,8,.273,1),(84,.33,-.332,21,0,1),
        (88,.33,-.344,22,0,1),(93,.33,-.23,15,0,.47),(99,.33,-.04,2,0,0),(104,.33,-.048,4,0,0)]
    for t,x,h,bow,lift,mix in beats:
        c=(x+.022,-.796+lift*.225,lift*.865)
        prop(t,c)
        p.body_at(t,x,h,bow,back=.055*max(0,bow)/22)
        p.carry(t,mix,(c[0],c[1],c[2]+.721),.251,.243,.72 if mix==1 else .05)
    p.arms(1);p.arms(11,OPEN,OPEN);p.arms(21,IN,IN);p.arms(86,IN,IN)
    p.arms(95,(42,10,-14,-14),(45,10,-15,-12));p.arms(104)
    for t,nod,turn,tilt in [(1,16,6,-3),(11,8,3,2),(23,-11,-5,3),(33,8,-6,3),
                            (40,5,17,1),(63,6,14,-1),(72,12,-7,-3),(85,-9,-5,2),(99,13,5,3),(104,15,2,4)]:
        p.head(t,nod,turn,tilt)
    p.eyes(1,29,-85,brow=9);p.eyes(17,4,-92);p.eyes(24,smile=1);p.eyes(28,smile=1)
    p.eyes(33,23,-71);p.eyes(38,69,14,brow=10);p.eyes(62,52,1)
    p.eyes(69,12,-77);p.eyes(76,4,-72,low=.15);p.eyes(87,0,-93);p.eyes(96,smile=1);p.eyes(104,smile=1)
    p.mouth((1,.16),(10,.38),(20,0),(27,.15),(33,.43),(42,.16),(64,.2),(71,.48),(84,.03),(96,.59),(104,.39))
    p.overlap(104,[(1,-3,0),(20,12,9),(29,-18,-4),(38,9,2),(50,-8,5),(61,10,1),
                   (75,-8,1),(86,13,9),(97,-7,-3),(104,2,0)])


def kitten(p):
    for t,nod,turn,tilt,open_,jaw in [(1,-13,-44,2,14,0),(11,-18,-39,6,29,.42),(20,-9,-31,2,108,.25),
            (29,2,-22,0,120,.5),(36,-4,-13,-3,107,.56),(48,-1,13,3,94,.21),
            (64,1,6,0,98,.25),(74,-9,-22,5,103,.4),(83,5,-15,3,110,.18),
            (88,0,-14,1,45,0),(96,-14,-41,4,29,.39),(104,-16,-40,2,15,.18)]:
        p.body(t,0,-.089 if t in (20,88) else -.03)
        p.head(t,nod,turn,tilt)
        p.arms(t,(open_,3,-13,-9),(open_+5,5,-12,-7))
        p.mouth((t,jaw))
        for side in (".L",".R"):
            p.key(t,"Head","Blink"+side,float(t in (29,88)))
    for side,s in ((".R",-1),(".L",1)):
        for t,h,fw in [(1,0,0),(24,0,0),(31,.16,.16),(42,.12,.13*s),
                       (53,.14,-.13*s),(65,.11,.12*s),(77,.14,.17),(84,0,0),(104,0,0)]:
            p.foot(t,side,s*h*.6,h,fw)
    p.overlap(104,[(1,4,0),(19,12,6),(29,-18,-6),(46,9,5),(68,-9,6),(83,14,-3),(94,-8,6),(104,1,0)])


def feline(p, prop):
    # Local Y is the line of travel. Front and rear feet have different
    # landing marks so the body can pass over the supporting pair.
    for t,y,z,angle,nod,turn,tilt in [
        (1,.97,.644,81,-78,-19,0),(6,.87,.612,82,-78,-16,2),
        (12,.72,.663,81,-79,-12,0),(18,.58,.611,82,-80,-14,-2),
        (24,.47,.655,81,-82,-17,0),(30,.37,.619,82,-76,-22,2),
        (36,.245,.65,80,-79,-27,0),(42,.245,.573,71,-77,-28,0),
        (49,.218,.451,60,-74,-31,2),(55,.16,.416,56,-67,-35,3),
        (61,.16,.422,56,-69,-39,-3),(72,.16,.414,56,-67,-40,1),
        (81,.16,.419,56,-66,-38,-3),(90,.16,.415,56,-66,-28,1),
        (98,.16,.423,57,-60,-29,0),(105,.13,.442,63,-60,-25,4),
        (113,.094,.469,73,-67,-27,8),(121,.068,.481,87,-78,-28,14),
        (128,.054,.486,92,-78,-26,22),(136,.054,.497,91,-79,-26,22),
        (144,.054,.486,92,-78,-26,22)]:
        p.move(t,"Hips",0,z-.745,-y)
        p.rot(t,"Hips",angle)
        p.head(t,nod,turn,tilt)
    for side,s in ((".L",1),(".R",-1)):
        # Lift near forepaw while far hind paw advances, then swap.
        front = ([(1,.18,0),(6,-.015,.114),(12,-.19,0),(24,-.19,0),
                  (30,-.38,.1),(36,-.561,0)] if s<0 else
                 [(1,-.011,0),(12,-.011,0),(18,-.215,.107),(24,-.406,0),
                  (36,-.406,0),(41,-.477,.068),(46,-.561,0)])
        for t,y,lift in front:
            p.paw(t,side,1,(s*.369,y,.213+lift),(0,-.86,-.54),.49)
        for t,x,y,z,dy,dz in [
            (49,.339,-.554,.213,-.86,-.54),(55,.295,-.539,.213,-.86,-.54),
            (64,.295,-.539,.213,-.86,-.54),(70,.295,-.539,.213,-.86,-.54),
            (76,.341,-.624,.405,-.88,.22),(81,.322,-.645,.578,-.79,.49),
            (86,.337,-.63,.545,-.86,.32),(94,.295,-.539,.213,-.86,-.54),
            (101,.295,-.539,.213,-.86,-.54),(108,.306,-.68,.243,-.88,-.47),
            (115,.3,-.898,.188,-.88,-.51),(123,.211,-1.056,.187,-.95,-.36),
            (133,.185,-1.068,.187,-.95,-.36),(144,.185,-1.068,.187,-.95,-.36)]:
            if 70<t<94 and s>0: continue
            p.paw(t,side,1,(s*x,y,z),(-s*.08,dy,dz),.48)
        hind = ([(1,1.085,0),(6,.925,.092),(12,.735,0),(24,.735,0),
                 (30,.514,.104),(36,.317,0)] if s>0 else
                [(1,.822,0),(12,.822,0),(18,.628,.113),(24,.433,0),
                 (35,.433,0),(40,.296,.081),(45,.164,0)])
        for t,y,lift in hind:
            p.foot(t,side,0,lift,-y)
        for t,y,x,z in [(48,.083,.13,.06),(54,-.082,.249,0),(98,-.082,.249,0),
                        (108,-.152,.171,0),(118,-.04,.121,0),(130,.031,.12,0),(144,.031,.12,0)]:
            p.foot(t,side,s*x,z,-y)
        for t,k in [(1,.035),(36,.045),(52,.63),(99,.63),(123,.45),(144,.45)]:
            p.move(t,"Pole_Knee"+side,s*k,0,0)
    p.eyes(1,40,0);p.eyes(16,48,-15);p.eyes(29,27,-36);p.eyes(36,-57,75,brow=14)
    p.eyes(51,-56,77);p.eyes(55,smile=1);p.eyes(58,smile=1);p.eyes(62,-48,53,brow=12)
    p.eyes(71,-49,57);p.eyes(78,smile=1);p.eyes(86,smile=1);p.eyes(91,-26,54)
    p.eyes(99,-16,-31,top=.24);p.eyes(111,-8,-60,top=.44);p.eyes(120,smile=1);p.eyes(144,smile=1)
    p.mouth((1,.22),(24,.37),(35,0),(59,.09),(75,.36),(88,.23),(94,0),(106,.48),(114,.02),(144,0))
    for t,ear in [(1,0),(18,3),(33,2),(46,-4),(56,6),(76,0),
                  (87,-3),(104,6),(119,11),(144,11)]:
        for side,sign in ((".L",1),(".R",-1)):
            p.rot(t,"Ear"+side,ear*.45,0,sign*ear)
            p.rot(min(t+1,144),"EarTip"+side,ear*.3,0,sign*ear*.42)
    # Unwind hip pitch on the tail, then add a sideways curl in world space.
    rest=p.b["Tail.01"].bone.matrix_local.to_3x3()
    for t,pitch,up,sweep in [(1,81,52,5),(18,82,44,0),(36,80,58,3),(48,61,30,10),
                              (55,56,-14,32),(71,56,-16,41),(86,56,-14,35),(99,57,-13,38),
                              (113,73,-13,24),(123,89,-18,25),(144,92,-19,29)]:
        matrix=Matrix.Rotation(radians(-pitch),3,"X") @ Matrix.Rotation(radians(sweep),3,"Z") @ Matrix.Rotation(radians(up),3,"X")
        p.key(t,"Tail.01","rotation_euler",(rest.transposed() @ matrix @ rest).to_euler())


SHOTS = [
    (leap, "Lompat dan mendarat", 48, [15], [1,12,21,27,30,41]),
    (pickup, "Ambil bintang", 66, [37], [8,22,27,32,48,55]),
    (catch, "Tangkap dan bawa bola", 76, [18,56], [6,14,16,20,44,70]),
    (chair, "Naik dan turun kursi", 80, [60,17,34], [17,26,32,45,60,68]),
    (cradle, "Angkat, gendong dan turunkan", 104, [52,5,45], [1,21,35,56,84,99]),
    (feline, "Empat kaki, duduk dan rebah", 144, [], [6,24,55,81,113,136]),
]
