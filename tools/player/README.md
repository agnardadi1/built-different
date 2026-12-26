# How the player is made
`src/` builds him in Blender (`pip install bpy`) from the MakeHuman base body (CC0). `produce.py` and `produce2.py` render every
option as light without colour, `export.py` turns that into `man/`, and `body.js` paints it in the game.
Needed next to the scripts: the assets of the npm package `ara3d-data` (1.4.0) and the MakeHuman target files. A full render takes
about three hours on two cores. The clothes, hair, tattoos and shoes are our own; the callers' shirts and suits come with MakeHuman.
