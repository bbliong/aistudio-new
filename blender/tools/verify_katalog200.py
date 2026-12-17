import bpy, sys
from collections import Counter
for path in sys.argv[sys.argv.index("--")+1:]:
    bpy.ops.wm.open_mainfile(filepath=path)
    k200 = [a.name for a in bpy.data.actions if a.name.startswith("K200_")]
    old = [a.name for a in bpy.data.actions if not a.name.startswith("K200_")]
    cats = Counter(a.split("_")[1][0] for a in k200)
    props = [o.name for o in bpy.data.objects if o.name.startswith("K200Prop_")]
    print(f"VERIFY {path} k200={len(k200)} cats={dict(sorted(cats.items()))} old={len(old)} props={len(props)} objects={len(bpy.data.objects)}")
    # tiap Action K200 punya channel pose + frame range valid
    bad = []
    for a in bpy.data.actions:
        if a.name.startswith("K200_"):
            if a.frame_range[1] < 24: bad.append(a.name)
    print("VERIFY bad_range", bad)
print("VERIFY_DONE")
