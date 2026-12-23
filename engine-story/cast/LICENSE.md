# Cast assets

`*.json` / `*.bin` / `eye.png` are built by `tools/mh_build.py` from MakeHuman's base human
(https://github.com/makehumancommunity/makehuman, `makehuman/data`): base mesh, skeleton, skin weights,
macro and expression targets, and the high-poly eyes. Those assets are released under **CC0 1.0**
(see LICENSE.ASSETS.md in that repository), so these derived files are CC0 too. Hair and eyebrows are
sculpted by our builder.

Rebuild (needs numpy, scipy, scikit-image and a MakeHuman checkout):

    python3 tools/mh_build.py <makehuman/data> cast maya --sex f --race asian   --muscle 0.45 --weight 0.45 --hair long
    python3 tools/mh_build.py <makehuman/data> cast ravi --sex m --race african --muscle 0.55 --weight 0.5  --hair cap
