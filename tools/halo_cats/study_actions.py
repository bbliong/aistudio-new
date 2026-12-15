"""Popo movement studies. Keys are samples in the 25 fps source clips."""
from math import radians

import bpy
from mathutils import Vector


class Pose:
    def __init__(self, rig, origin):
        self.rig = rig
        self.b = rig.pose.bones
        self.origin = origin

    def frame(self, t):
        return 1 + round((t - self.origin) * 24 / 25)

    def key(self, t, bone, path, value):
        b = self.b[bone]
        if path in ("location", "rotation_euler"):
            setattr(b, path, value)
        else:
            b[path] = float(value)
            path = f'["{path}"]'
        b.keyframe_insert(data_path=path, frame=self.frame(t), group=bone)

    def move(self, t, name, x=0, y=0, z=0):
        self.key(t, name, "location", (x, y, z))

    def rot(self, t, name, x=0, y=0, z=0):
        self.key(t, name, "rotation_euler", tuple(map(radians, (x, y, z))))

    def body(self, t, x=0, h=-.025, lean=0, twist=0, bow=0):
        self.move(t, "Hips", x, h)
        self.rot(t, "Spine", bow*.55, twist*.45, lean*.6)
        self.rot(t, "Chest", bow*.45, twist*.55, lean*.4)

    def head(self, t, nod=0, turn=0, tilt=0):
        self.rot(t, "Head", nod, turn, tilt)

    def eyes(self, t, x=0, y=0, smile=0, top=0, low=0, curve=0, brow=0):
        self.move(t, "Gaze", x*.001, y*.001)
        self.key(t, "Head", "Kelopak Senyum", smile)
        for side, sign in ((".L", 1), (".R", -1)):
            for name, val in (("Kelopak Atas", top), ("Kelopak Bawah", low), ("Squint Bawah", curve)):
                self.key(t, "Head", name+side, val)
            self.move(t, "Brow"+side, 0, brow*.001)
            self.rot(t, "Brow"+side, z=brow*.5*sign)

    def mouth(self, *pairs):
        for t, value in pairs:
            self.key(t, "Head", "Jaw Open", value)

    def arm(self, t, side, reach=14, bend=3, swing=-8, curl=-9, wrist=0, pose="", weight=1):
        sign = -1 if side == ".L" else 1
        self.rot(t, "UpperArm"+side, swing, -sign*reach*.05, sign*reach)
        self.rot(t, "Forearm"+side, curl, sign*4, sign*bend)
        self.rot(t, "Hand"+side, curl*.2, 0, sign*wrist)
        for name in ("Kepal", "Buka", "Tunjuk", "Genggam"):
            self.key(t, "Hand"+side, name, weight if name == pose else 0)

    def arms(self, t, left=(), right=()):
        self.arm(t, ".L", *left)
        self.arm(t, ".R", *right)

    def foot(self, t, side, dx=0, lift=0, forward=0, roll=0):
        self.move(t, "IK_Foot"+side, -dx, forward, lift)
        self.rot(t, "IK_Foot"+side, -roll/2, roll, roll*.45)

    def overlap(self, end, ticks):
        # Keep the tips behind the weight transfer without extending a clip.
        for t, sway, ear in ticks:
            for j, w in enumerate((1, .55, .32, .16)):
                f = t if t in (self.origin, end) else min(t+j, end)
                self.rot(f, f"Tail.0{j+1}", (7+abs(sway)*.34)*w, 0, sway*w)
            for side, sign in ((".L", 1), (".R", -1)):
                self.rot(t, "Ear"+side, ear*.45, 0, sign*ear)
                self.rot(min(t+1, end), "EarTip"+side, ear*.3, 0, sign*ear*.42)

    def contact(self, samples):
        # Wrist targets are in Root space. Compose with the evaluated chest
        # after the body curves exist, so the paws follow the breathing arc.
        for t, mix, offset in samples:
            bpy.context.scene.frame_set(self.frame(t))
            chest = self.b["Chest"]
            transform = chest.matrix @ chest.bone.matrix_local.inverted()
            for side, sign in ((".L", 1), (".R", -1)):
                wrist = self.b["IK_Hand"+side]
                rest = wrist.bone.matrix_local
                aim = Vector((-sign*.56, -.72, -.43)).normalized()
                q = rest.to_3x3().col[1].rotation_difference(aim)
                mat = transform @ q.to_matrix().to_4x4() @ rest
                # The two thumbs sit on opposite faces. Move the wrists
                # closer as the upper palm slides clear of the lower one.
                gap = .245 - (.022 if offset > 0 else .011)*(offset/.045)**2
                mat.translation = transform @ Vector((sign*gap, -.558+.012*sign,
                                                      1.263+sign*offset))
                wrist.matrix = mat
                wrist.rotation_euler.rotate_axis("Y", radians(37 if sign < 0 else 16))
                self.key(t, wrist.name, "location", wrist.location.copy())
                self.key(t, wrist.name, "rotation_euler", wrist.rotation_euler.copy())
                self.key(t, wrist.name, "IK", mix)
                self.move(t, "Pole_Elbow"+side, sign*.19, -.09, .51)


FIST = (56, 59, -14, -23, 0, "Kepal")
OPEN = (72, 22, -12, -16, 4, "Buka", .83)
IN = (9, -14, -23, -28, 0, "Genggam", .56)


def sway(p):
    for t, d in [(16,-.3), (20,.45), (24,1), (28,.5), (32,.12), (42,.12), (48,.15), (53,0), (56,0)]:
        p.body(t, d*.083, -.045-.035*abs(d), -d*14, 5*d)
        p.head(t, -2, 12 if t>48 else 0, -d*5)
    elbows = (58, -63, -14, -23, 6, "Kepal")
    p.arms(16, elbows, elbows)
    p.arms(24, (68,-69,-8,-22,7,"Kepal"), elbows)
    p.arms(32, (27,-12,-17,-25,0,"Kepal"), (25,-9,-14,-24,0,"Kepal"))
    p.arms(48, (27,-12,-17,-25,0,"Kepal"), (25,-9,-14,-24,0,"Kepal"))
    p.arms(55)
    p.eyes(16,smile=1); p.eyes(29,smile=1); p.eyes(32,-36,12,brow=16)
    p.eyes(45,-36,12,brow=14); p.eyes(48,100,57,brow=15); p.eyes(56,68,41)
    p.mouth((16,.6),(24,.35),(29,.45),(32,.19),(48,.16),(55,0))
    p.overlap(56, [(16,4,4),(24,-17,12),(32,13,-7),(46,4,0),(52,9,5),(56,5,0)])


def kicks(p):
    for t,d in [(30,-1),(32,0),(34,1),(38,1),(40,0),(42,-1),(46,-1),(52,-1)]:
        p.body(t, -.126*d, -.048 if d else -.112, 14*d, 7*d, -2 if d else 4)
        p.head(t, -4 if t>44 else 0, d*4, d*6)
        up=(89,12,-9,-7,-4,"Buka",.75)
        down=(39,5,-9,-8,6,"Buka",.5)
        if d:
            p.arms(t, *((up,down) if d>0 else (down,up)))
        else:
            p.arms(t,(67,4,-11,-9),(68,4,-12,-8))
        for side, sign in ((".L",1),(".R",-1)):
            if sign==d:
                p.foot(t, side, sign*.21, .237, .17, sign*20)
            else:
                p.foot(t,side)
    p.eyes(30,smile=1); p.eyes(44,smile=1); p.eyes(46,-72,88,brow=19)
    p.eyes(52,-69,85,brow=12)
    p.mouth((30,.56),(40,.73),(44,.55),(46,.06),(52,0))
    p.overlap(52,[(30,12,5),(34,-12,8),(40,0,9),(44,12,4),(47,10,-5),(52,7,0)])


def glance(p):
    p.body(10, -.04,-.04,4); p.body(19,-.045,-.036,4)
    p.body(22,.04,-.09,-2,-5,4); p.body(25,.095,-.055,-4,-9)
    p.body(31,-.012,-.075,0,-12)
    p.head(10,0,6); p.head(16,0,4,-3); p.head(23,3,-11,3); p.head(31,0,-8)
    p.arms(10,FIST,FIST); p.arms(19,FIST,FIST); p.arms(24)
    p.arms(31,(18,2,-22,-6),(22,0,11,-4))
    p.eyes(10,60,11,brow=15); p.eyes(13,-89,10,low=.27,curve=.7,brow=4)
    p.eyes(19,-84,12,low=.29,curve=.8); p.eyes(22,smile=1)
    p.eyes(23,smile=1); p.eyes(25,-76,8); p.eyes(31,-65,7)
    p.mouth((10,.2),(13,0),(31,0))
    p.foot(22,".R"); p.foot(26,".R",.072,.123,.125,11)
    p.foot(31,".R",.21,0,.14)
    p.foot(25,".L"); p.foot(31,".L",0,.046,-.035,-4)
    p.overlap(31,[(10,-9,0),(15,6,5),(21,13,11),(26,-10,-3),(31,-6,3)])


def rub(p):
    p.body(44,0,-.064,-4,11,9); p.body(52,.01,-.067,-4,10,8)
    p.body(59,.025,-.036,-3,11,1); p.body(66,.018,-.05,-2,12,4)
    p.body(76,0,-.034,1,10,2)
    p.head(44,10,-10,2); p.head(49,8,-11); p.head(56,0,-16,-5); p.head(76,3,-15)
    p.eyes(44,-22,-97,brow=8); p.eyes(48,-82,-59); p.eyes(53,-95,12,brow=12)
    p.eyes(60,-88,6); p.eyes(64,-87,0,top=.21); p.eyes(76,-85,12,top=.18)
    p.mouth((44,0),(52,0),(56,.55),(60,0),(64,.4),(68,.08),(72,.35),(76,0))
    p.arms(44,IN,(18,9,-34,-47,5,"Kepal"))
    p.arms(52,IN,(31,6,-35,-37,0,"Buka"))
    p.arms(56,IN,(31,66,-32,-52,8,"Buka",.77))
    p.arms(60,IN,IN); p.arms(76,IN,IN)
    p.overlap(76,[(44,-8,4),(53,9,-2),(60,2,5),(68,-6,7),(76,4,1)])
    p.contact([(44,0,0),(56,0,0),(58,.55,-.024),(60,1,0),(64,1,.045),
               (68,1,0),(72,1,-.042),(76,1,0)])


def point(p):
    p.body(68,.08,-.06,-5,-11); p.body(72,.04,-.046,-2,-17)
    p.body(76,-.055,-.055,5,-17,2); p.body(80,-.04,-.031,3,-16)
    p.body(88,-.04,-.03,3,-16); p.body(96,.03,-.03,-1,-6)
    p.head(68,2,-10); p.head(73,1,-14); p.head(78,-3,-8,3)
    p.head(89,-1,-8,2); p.head(96,4,-9,-4)
    p.foot(68,".R",.12,.12,.07,9); p.foot(72,".R",0,0,0)
    p.foot(72,".L",.14); p.foot(74,".L",.055,.081); p.foot(76,".L")
    p.arms(68,(),(19,4,-24,-9,0,"Kepal"))
    p.arms(72,(26,3,8,-10),(38,65,-18,-22,8,"Kepal"))
    p.arms(76,(),(90,12,-7,-10,2,"Tunjuk"))
    p.arms(80,(),(88,12,-7,-10,1,"Tunjuk"))
    p.arms(88,(),(88,12,-7,-10,1,"Tunjuk"))
    p.arms(92,(),(40,35,-15,-27,6,"Genggam"))
    p.arms(96)
    p.eyes(68,-85,14,brow=-8); p.eyes(76,-84,11,brow=-12)
    p.eyes(91,-83,10,brow=-6); p.eyes(95,smile=1); p.eyes(96,smile=1)
    p.mouth((68,0),(72,.48),(76,.24),(79,.54),(83,.1),(87,.32),(92,0))
    p.overlap(96,[(68,-7,5),(72,10,2),(77,16,-6),(85,5,1),(91,-9,6),(96,1,4)])


def soften(p):
    hip=(73,-63,-26,-30,-8,"Kepal",.7)
    p.body(42,-.042,-.033,4,15); p.body(58,-.04,-.04,4,15)
    p.body(66,0,-.095,1,10,7); p.body(73,.039,-.044,-5,9,4)
    p.body(84,.038,-.047,-5,9,3)
    p.head(42,-2,9); p.head(59,-4,10,2); p.head(67,6,1,-3)
    p.head(74,7,5,-5); p.head(84,5,6,-4)
    p.arms(42,(),hip); p.arms(60,(),hip); p.arms(66,(18,2,-9,-9),(21,6,-8,-9))
    p.arms(73); p.arms(84)
    p.eyes(42,81,31,brow=3); p.eyes(59,78,31,brow=10); p.eyes(63,72,11,brow=16)
    p.eyes(66,smile=1,brow=18); p.eyes(68,smile=1,brow=18)
    p.eyes(72,49,-81,top=.06,brow=14); p.eyes(84,44,-75,brow=10)
    p.mouth((42,0),(48,.26),(54,.45),(60,.19),(66,.38),(72,.12),(79,0),(84,.03))
    p.overlap(84,[(42,7,0),(54,-7,2),(66,13,14),(73,0,8),(84,4,4)])


def explain(p):
    p.body(75,.038,-.05,-4,15,4); p.body(92,.072,-.11,-8,14,8)
    p.body(104,-.045,-.024,5,16,-3); p.body(112,-.04,-.044,4,15)
    p.body(127,0,-.068,1,12,5); p.body(141,.03,-.04,-3,14)
    p.body(160,.076,-.05,-8,17,4); p.body(174,.045,-.045,-4,16)
    p.body(184,0,-.09,0,10,5); p.body(194,-.03,-.02,3,16,-3)
    for t,n,d,r in [(75,-3,9,-2),(89,0,6,0),(93,5,6,-5),(106,-7,6,3),
                    (126,2,1,-5),(143,4,6,2),(160,-1,4,5),(180,4,9,1),(194,-5,8,-2)]:
        p.head(t,n,d,r)
    p.arms(75,IN,IN); p.arms(82,IN,IN); p.arms(92,(32,-20,-16,-28),(32,-20,-16,-28))
    p.arms(107,OPEN,OPEN); p.arms(114,OPEN,OPEN); p.arms(127)
    p.arms(143,(25,18,-21,-20),IN); p.arms(159,(76,15,-18,-14,3,"Buka"),IN)
    p.arms(176,(71,18,-11,-13,6,"Buka"),IN)
    p.arms(184,(37,8,-12,-19),(34,22,-19,-15))
    p.arms(194,OPEN,OPEN)
    for t,x,y,mood in [(75,85,35,0),(88,89,25,0),(92,0,0,1),(97,0,0,1),
                       (102,94,45,0),(117,88,31,0),(123,-73,14,0),(134,-71,16,0),
                       (138,64,-54,0),(156,89,-8,0),(176,83,16,0),(182,83,16,0),(194,90,42,0)]:
        p.eyes(t,x,y,mood,brow=11 if t<120 else 5)
    p.mouth((75,.52),(83,0),(92,.7),(101,.45),(109,0),(119,.42),(126,.12),
            (139,0),(150,.2),(160,.55),(167,.12),(173,.3),(181,0),(194,.25))
    p.overlap(194,[(75,3,1),(92,-14,8),(109,17,-5),(126,3,6),(143,-6,1),
                  (160,-14,-2),(181,9,8),(194,1,-4)])
    p.contact([(75,1,.015),(81,1,0),(87,.5,-.02),(91,0,0)])


def present(p):
    high=(87,35,-9,-9,5,"Buka",.95)
    side=(64,-61,-26,-25,0,"Kepal",.8)
    p.arms(12,high,side); p.arms(44,(82,32,-9,-12,-3,"Buka"),side)
    p.arms(81,(84,35,-8,-11,3,"Buka"),side)
    p.arms(94,high,side); p.arms(106,(94,32,-8,-9,2,"Buka"),IN)
    p.arms(123,(89,29,-8,-11,2,"Buka"),IN)
    for t,x,lean in [(12,-.046,3),(35,-.038,2),(54,-.026,1),(83,-.04,3),
                     (93,-.042,4),(101,-.025,2),(108,.035,-4),(123,.02,-3)]:
        p.body(t,x,-.06 if t==101 else -.036,lean,6)
    for t,n,d,r in [(12,2,-7,1),(33,3,-5,2),(44,-4,13,-6),(66,-3,12,-4),
                    (84,-3,13,-4),(94,0,-6,2),(105,6,-9,4),(123,1,-7,3)]:
        p.head(t,n,d,r)
    for t,x,y,sm in [(12,-21,5,0),(32,-20,4,0),(36,92,54,0),(81,92,49,0),
                     (88,-43,9,0),(99,-42,12,0),(104,0,0,1),(111,0,0,1),(118,-16,-8,0)]:
        p.eyes(t,x,y,sm,brow=14 if t<90 else 6)
    p.eyes(123,-21,4,top=.22,low=.16,curve=.32)
    p.mouth((12,.24),(21,.65),(29,.1),(37,.4),(45,0),(58,.49),(64,.17),
            (73,.46),(82,.06),(93,0),(105,.53),(116,.12),(123,.32))
    p.overlap(123,[(12,4,2),(32,-7,5),(44,9,-3),(66,2,3),(87,-6,0),
                   (102,8,11),(110,-3,5),(123,6,3)])


STUDIES = {47:point, 44:rub, 12:kicks, 25:glance, 6:sway, 46:soften, 43:explain, 49:present}
