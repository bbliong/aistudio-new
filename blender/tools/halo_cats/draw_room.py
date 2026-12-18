import math

def room(root, box, oval):
    pink, cream, wood, aqua = "f6c9d4", "fdf4e3", "cf9d6f", "9adbd6"
    box(root, "Floor", (0, -1.5, -0.05), (4.4, 9, 0.1), "F4B887", 0.02)
    box(root, "Wall", (0, 2.55, 2.1), (4.4, 0.1, 4.2), pink, 0.02)
    for i in range(-9, 10): box(root, "Batten", (i * 0.25, 2.49, 2.05), (0.03, 0.03, 4.1), "f0b6c6", 0.004)
    for sx, sz in [(-1.0, 3.24), (0.1, 3.46), (1.3, 3.18)]:
        for k in range(3):
            oval(root, "Star", (sx, 2.47, sz), (0.11, 0.02, 0.04), cream).rotation_euler[1] = k * math.pi / 3
        oval(root, "StarCore", (sx, 2.47, sz), (0.05, 0.02, 0.05), cream)
    oval(root, "Rug", (0, -0.35, 0.001), (1.25, 0.95, 0.001), "f7dfe6")
    box(root, "Loft", (0, 1.45, 2.71), (3.9, 1.1, 0.12), wood, 0.02)
    box(root, "Mattress", (0, 1.45, 2.84), (3.5, 0.95, 0.14), cream, 0.05)
    oval(root, "Blanket", (1.0, 1.5, 3.05), (0.55, 0.18, 0.16), aqua)
    oval(root, "BlanketEnd", (0.50, 1.5, 3.05), (0.03, 0.16, 0.14), "7fcac6")
    box(root, "Rail", (0, 0.95, 2.81), (3.9, 0.06, 0.22), wood, 0.01)
    for sx in (-1.56, 1.56): box(root, "Post", (sx, 0.95, 1.33), (0.11, 0.11, 2.66), wood, 0.01)
    t = math.radians(-7.3)
    for sx in (-0.26, 0.26):
        box(root, "LadderRail", (-0.45 + sx, 0.6 - 1.4 * math.sin(t), 1.4 * math.cos(t)), (0.07, 0.07, 2.8), wood, 0.01).rotation_euler[0] = t
    for k in range(6):
        box(root, "Rung", (-0.45, 0.6 - (0.35 + 0.44 * k) * math.sin(t), (0.35 + 0.44 * k) * math.cos(t)), (0.58, 0.055, 0.055), wood, 0.008).rotation_euler[0] = t
    box(root, "Shelf", (-1.34, 0.3, 0.3), (0.85, 0.34, 0.6), "e2c19a", 0.02)
    for i, c in enumerate(("e98a8a", "f2c14e", "8ecae6", "a8d5a2", "c8a2c8", "f4a261", "9adbd6", "f7a1b8")):
        box(root, "Book", (-1.7 + i * 0.1, 0.3, 0.72), (0.08, 0.26, 0.24), c, 0.006)
    box(root, "ArtFrame", (-1.34, 2.46, 1.55), (0.52, 0.06, 0.62), wood, 0.01)
    box(root, "Art", (-1.34, 2.42, 1.55), (0.44, 0.02, 0.54), "fbe7c6", 0.005)
    box(root, "Cushion", (1.38, 0.8, 0.13), (0.6, 0.6, 0.26), "f6d98a", 0.08)
    oval(root, "Bunny", (1.42, 0.78, 0.4), (0.13, 0.11, 0.15), "fdf6ec")
    oval(root, "BunnyHead", (1.42, 0.76, 0.58), (0.11, 0.1, 0.1), "fdf6ec")
    for ex in (-0.05, 0.05):
        oval(root, "BunnyEar", (1.42 + ex, 0.76, 0.71), (0.03, 0.02, 0.1), "fdf6ec")
        oval(root, "BunnyEye", (1.42 + ex, 0.665, 0.6), (0.01, 0.01, 0.012), "4a4040")
    for x, y, r in [(-1.34, 0.3, 0.5), (1.38, 0.8, 0.38), (-0.45, 0.78, 0.36)]:
        oval(root, "Shadow", (x, y, 0.022), (r * 1.2, r * 0.85, 0.01), "dcc0a4")
        oval(root, "ShadowIn", (x, y, 0.026), (r * 0.8, r * 0.55, 0.008), "cfae90")
    for i in range(7):
        box(root,"Board seam",(-1.8+.6*i,-1.5,.0002),(.009,9,.0003),"CA8868",0)
    box(root,"Wall trim",(0,2.40,.14),(4.4,.12,.28),cream,.015)
    for i in range(3):
        oval(root,"Hill",(-1.48+.13*i,2.395,1.40),(.085,.015,.06+i*.035),"89C4B1")
    oval(root,"Sun",(-1.26,2.395,1.68),(.075,.014,.075),"F6B657")
    for x in (.68,1.26):
        oval(root,"Band",(x,1.5,3.05),(.062,.192,.17),"FCE49D")

    box(root,"Desk edge",(-1.34,.3,.60),(.89,.40,.06),"A67557",.02)
    box(root,"Loft lip",(0,.891,2.70),(3.9,.045,.045),"B17C58",.01)
    for x in (-.71,-.19):
        oval(root,"Bolt",(x,.89,2.71),(.022,.026,.022),"FBE2A9")
    oval(root,"Bunny nose",(1.42,.655,.55),(.02,.014,.015),"D98B82")
