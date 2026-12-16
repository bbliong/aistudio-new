"""Popo's in-place, eight-second dance. Units are rig space, degrees and 24 fps."""

from math import radians


def choreograph(bones, smile):
    def key(name, frame, channel, value):
        bone = bones[name]
        setattr(bone, channel, value)
        bone.keyframe_insert(channel, frame=frame, group=name)

    def rot(name, frame, x=0, y=0, z=0):
        key(name, frame, "rotation_euler", tuple(map(radians, (x, y, z))))

    def move(name, frame, x=0, y=0, z=0):
        key(name, frame, "location", (x, y, z))

    def body(f, shift=0, height=-.012, lean=0, twist=0, bow=0, tilt=0, turn=0, nod=0):
        move("Hips", f, shift, height, 0)
        rot("Spine", f, bow * .55, twist * .45, lean * .58)
        rot("Chest", f, bow * .45, twist * .55, lean * .42)
        rot("Head", f, nod, turn, tilt)

    def arm(f, side, reach=0, bend=0, swing=0, curl=0, wrist=0):
        sign = -1 if side == ".L" else 1
        rot("UpperArm" + side, f, swing, -sign * reach * .05, sign * reach)
        rot("Forearm" + side, f, curl, sign * 4 if bend else 0, sign * bend)
        rot("Hand" + side, f, curl * .2, 0, sign * wrist)

    def arms(f, left=(), right=()):
        arm(f, ".L", *left)
        arm(f, ".R", *right)

    def foot(f, side, out=0, forward=0, lift=0, toe=0, roll=0):
        sign = 1 if side == ".L" else -1
        move("IK_Foot" + side, f, -sign * out, forward, lift)
        rot("IK_Foot" + side, f, -toe, sign * roll, sign * roll * .5)

    # Settle, look across the stage, load the supporting leg.
    body(1)
    body(6, .012, -.02, -1, 0, 1, 1, 0, 1)
    body(11, .065, -.035, -5, 9, 0, -5, 11, -4)
    body(15, .025, -.132, 1, 4, 8, -6, 5, 5)
    relaxed = (12, 1, -7, -9)
    arms(1, relaxed, relaxed)
    arms(9, (18, 3, -7, -8), (18, 2, 2))
    arms(15, (24, 4, 23, -6), (32, 5, 21, -7))
    for side in (".L", ".R"):
        foot(1, side)

    # Five accents, each with a passing pose on two feet. Counterbalance
    # the extended paw with the high arm on that side and a low opposite arm.
    for i, f in enumerate((22, 32, 42, 52, 62)):
        d = (-1) ** i
        side = ".L" if d > 0 else ".R"
        extra = 10 if f == 62 else 0
        body(f - 5, 0, -.105, 0, -5*d, 5, -5*d, -6*d, 2)
        body(f, -.129*d, -.033, (10 + i % 3)*d, 6*d, -2,
             (3 + i)*d, 7*d, 5 if not i else -4)
        high = (88 + 6*(i % 3), 15, -9, -7, -6)
        low = (33 + 6*(i % 2), 5, -10, -10, 8)
        arms(f - 4, (57, 9, -8, -6), (60, 7, -10, -5))
        arms(f + 1, *((high, low) if d > 0 else (low, high)))
        foot(f - 5, side)
        foot(f - 3, side, .025, .108, .145, -9, 6)
        foot(f, side, .208, .184, .246, 17, 23)
        if extra:
            body(65, -.145, -.036, 14, 7, -1, 6, 13, -7)
            body(72, -.137, -.038, 13, 8, -1, 6, 11, -6)
            foot(72, side, .194, .176, .241, 15, 20)
            arms(72, (90, 11, -8, -7, -6), (47, 7, -11, -6, 10))
        foot(f + extra + 3, side, .07, .082, .105, 4, 9)
        foot(f + extra + 5, side)

    # Reaction, asymmetric shrug, two short bursts of laughter.
    body(78, 0, -.094, 0, 0, 6, 3, -4, 3)
    body(84, .063, -.024, -3, -12, 0, -8, -17, 2)
    body(89, .071, -.033, -3, -13, 1, -9, -16, 1)
    body(95, .035, -.091, -5, 19, 7, -3, 6, 12)
    body(97, .016, -.085, -4, 18, 8, -4, 5, 11)
    body(101, -.073, -.026, 9, 7, -4, 8, 6, -6)
    body(104, -.044, -.088, 7, 5, 3, 6, 3, 3)
    body(108, -.051, -.027, 6, 4, -3, 5, 4, -5)
    body(112, .018, -.042, -1, -3, 0, 2, 5, 1)
    arms(79, (22, 4, -5, -14), (16, 6, -8, -14))
    arms(85, (17, 10, -6, -25), (49, 53, -19, -23, 14))
    arms(89, (16, 8, -9, -25), (50, 47, -18, -25, 8))
    arms(93, (10, -15, -25, -23), (14, -12, -27, -25))
    arms(102, (8, -16, -26, -23), (9, -12, -27, -25))
    arms(105, (32, 22, -21, -23), (41, 27, -22, -23))
    arms(109, (51, 39, -11, -17, 9), (57, 44, -11, -17, 10))

    # Wind up against the turn, jump, then absorb and spring out in a star.
    body(117, .035, -.161, -5, -23, 10, 2, -9, 3)
    body(120, 0, -.014, 0, 13, 0, 0, 16, -5)
    body(127, 0, -.014, 2, 0, -3, -2, 0, 1)
    body(134, 0, -.015, 0, -12, 1, 0, 17, 2)
    body(137, -.042, -.162, 5, 6, 10, 2, 9, 5)
    body(141, .012, -.082, -1, 5, 4, -2, 5, -2)
    body(144, 0, -.012, 0, 0, 0, -2, 3, -3)
    body(151, 0, -.012, 5, 6, -3, 6, 7, -4)
    body(158, 0, -.012, 1, 1, 1, 3, 1, 2)
    body(161, .018, -.181, -3, -4, 12, 4, -3, 6)
    body(166, -.012, -.02, 2, 0, -1, -2, -4, -5)
    body(170, 0, -.049, 0, 1, 2, 0, 4, 1)
    body(177, .072, -.028, -6, 6, -1, -5, 5, -4)
    body(182, .064, -.03, -5, 6, 0, -5, 4, -2)
    body(189, .006, -.016, 0, 0, 1, 1, 0, 1)
    body(193)
    for frame, angle in ((1, 0), (120, 0), (123, 61), (127, 180),
                         (131, 299), (134, 360), (193, 360)):
        rot("Root", frame, y=angle)
    # Lift the whole rig along a parabola, including both IK targets.
    # Foot keys underneath describe only the tuck and extension.
    move("Root", 1)
    for apex, height in ((127, .379), (151, .439)):
        for offset in range(-7, 8):
            move("Root", apex + offset, 0, height * (1 - (offset/7)**2))
    move("Root", 193)
    for side in (".L", ".R"):
        foot(120, side)
        foot(127, side, -.075, .03, .138 if side == ".L" else .044, -15, 0)
        foot(134, side)
        foot(144, side)
        foot(151, side, .26, .124, .105, 9, 27)
        foot(158, side)
        foot(193, side)
    arms(117, (39, 0, -36, -29), (36, 3, 29, -8))
    arms(121, (74, 7, 8, -11), (84, 4, -14, -12))
    arms(127, (81, 18, -14, -13), (75, 13, -12, -19))
    arms(134, (82, 6, -9, -4), (72, 4, 10, -8))
    arms(139, (24, 2, 26, -8), (29, 2, 24, -7))
    arms(143, (36, 3, 11, -9), (37, 4, 16, -6))
    arms(148, (99, 9, -9, -10), (97, 11, -10, -10))
    arms(152, (108, 13, -13, -11, -8), (90, 5, -7, -6, -6))
    arms(158, (72, 5, -7, -7), (69, 5, -6, -8))
    arms(163, (17, 3, -12, -15), (14, 6, -14, -14))
    arms(168, (23, 4, 6, -9), (22, 4, 6, -10))
    arms(174, (17, 4, -8, -13), (68, 47, -7, -9, -17))
    arms(177, (15, 4, -8, -13), (70, 51, -7, -10, 22))
    arms(180, (14, 3, -7, -14), (68, 48, -6, -9, -18))
    arms(183, (14, 2, -7, -14), (64, 44, -7, -10, 18))
    arms(190, relaxed, (14, 3, -7, -6))
    arms(193, relaxed, relaxed)
    expression(bones, smile, move, rot)
    follow_through(rot)


def expression(bones, smile, move, rot):
    head = bones["Head"]

    def keys(prop, samples):
        for frame, value in [(1, 0), *samples, (193, 0)]:
            head[prop] = float(value)
            head.keyframe_insert(data_path=f'["{prop}"]', frame=frame, group="Mimik")

    keys(smile, [(13, 0), (15, 1), (17, 0), (26, 0), (30, 1), (59, 1), (62, 0),
                 (76, 0), (78, 1), (81, 0), (94, 0), (98, 1),
                 (108, 1), (112, 0), (120, 0), (123, 1), (131, 1), (134, 0),
                 (159, 0), (161, 1), (163, 0), (170, 0), (174, 1), (181, 1), (187, 0)])
    for side in (".L", ".R"):
        keys("Blink" + side, [(81, 0), (86, .21 if side == ".L" else .06),
                              (91, .13), (94, 0)])
    keys("Jaw Open", [(10, .16), (15, 0), (22, .36), (27, .24), (34, .63),
                      (42, .37), (52, .6), (59, .45), (62, .77), (69, .68),
                      (75, 0), (92, 0), (96, .28), (100, .97), (104, .46),
                      (107, .88), (113, 0), (118, 0), (125, .56), (137, .08),
                      (143, .29), (149, 1), (154, .95), (161, 0), (166, .28),
                      (170, .09), (177, .32), (182, .22), (189, 0)])
    # Gaze drives UV translation. The quick eye movements precede the head.
    for f, x, y in [(1,0,0), (4,0,0), (6,102,39), (11,62,21), (15,12,-7),
                    (19,61,-85), (25,67,-78), (30,0,0), (59,0,0), (62,78,83),
                    (69,78,83), (71,-108,19), (78,-85,21), (85,-66,16),
                    (89,-68,18), (92,19,-93), (96,22,-108), (100,0,0), (109,0,0), (112,91,57),
                    (117,104,42), (123,0,0), (131,0,0), (135,54,-62), (139,36,-42),
                    (142,35,73), (152,22,43), (155,23,15), (158,6,-61),
                    (165,-61,31), (171,-42,14), (177,0,0), (193,0,0)]:
        move("Gaze", f, x/1000, y/1000)
    for f, left, right, angle in [(1,0,0,0), (8,16,-7,10), (15,-18,-17,-4),
            (23,13,9,4), (32,12,15,0), (54,12,11,0), (59,0,1,0), (63,17,17,8),
            (72,16,8,6), (78,-9,-8,-5), (84,-23,17,-14), (91,-21,14,-11),
            (98,16,13,7), (104,4,8,2), (108,16,15,6), (117,-17,-19,-9),
            (127,10,12,4), (137,-14,-16,-3), (148,17,16,9), (156,14,14,5),
            (161,-18,-17,-6), (167,8,15,6), (177,15,13,4), (193,0,0,0)]:
        for side, y, a in [(".L", left, angle), (".R", right, -angle)]:
            move("Brow"+side, f, 0, y/1000)
            rot("Brow"+side, f, z=a)


def follow_through(rot):
    # The tail base changes direction first. Its tip takes three more frames.
    tail = [(1,3,0), (10,11,6), (16,8,-4), (23,15,-10), (33,3,12),
            (43,14,-9), (53,4,10), (63,14,-10), (69,9,-6), (76,12,4),
            (83,3,9), (92,7,4), (100,15,-8), (106,8,-2), (112,13,-7),
            (117,15,8), (123,1,-17), (129,4,-13), (135,14,12), (139,17,9),
            (146,5,-5), (151,-3,-11), (157,10,1), (161,18,5), (167,6,-6),
            (176,13,-9), (183,7,-4), (189,3,0)]
    for i, weight in enumerate((1, .54, .32, .15)):
        for f, rise, sweep in tail + [(193,3,0)]:
            rot(f"Tail.0{i+1}", f if f in (1,193) else f+i, rise*weight, 0, sweep*weight)
    for side, sign in ((".L", -1), (".R", 1)):
        for f, fold, tilt in [(1,0,0), (8,-5,5), (16,9,12), (23,-4,3), (33,3,9),
                (43,-4,3), (53,3,10), (60,1,6), (63,-6,-3), (68,0,1), (79,6,9),
                (85,-3,10+sign*8), (92,0,8+sign*7), (101,-6,4), (105,7,8),
                (110,-4,0), (118,10,13), (124,-10,6), (132,0,3), (138,10,15),
                (148,-9,2), (155,-3,0), (162,12,16), (167,-6,-2), (172,2,4),
                (178,-3,6), (185,0,3), (193,0,0)]:
            rot("Ear"+side, f, fold, 0, sign*tilt)
            rot("EarTip"+side, f if f in (1,193) else f+2, fold*.55, 0, sign*tilt*.3)
