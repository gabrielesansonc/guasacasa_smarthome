# Guasacasa | Three.js handoff

Unzip and open dist/index.html in a WebGL 2 browser. The ready-to-run viewer works offline. No accounts, photos, remote scripts or device credentials are included. Drag to orbit, scroll or pinch to zoom, right-drag or two-finger pan. The lower room strip scrolls horizontally. Ground includes double-height windows and six fans. Upper includes two bedroom fans. Both shows both floors.

## Edit
Use Node 22+, npm install and npm run build. Reload dist/index.html. Edit house.js for the layout, details.js for the lounge, doors and ship, viewer.js for cameras and search, dist/index.html for the interface. The build overwrites dist/viewer.js. Three.js license is in dist.

## Scale and assumptions
This is a visual approximation based on 30 photos. No surveyed measurements. One unit is one metre, Y up. The hall spans X −5 to 5, Z −4 to 3. The terrace is at negative Z. From the front entry the dining room is left and stairs right. The upper hall runs above the kitchen side. Bedrooms are assigned by photo sequence. Equal room widths, bed sizes, 17 risers and slab depths are estimates. Only visible areas are furnished. The area behind the TV-side partition under the bedrooms is unknown and omitted. No roof, bathrooms, pool or garden model.

Calibrate first using clear hall width, sliding doors to kitchen bar, stair rise and run, then room widths and furniture sizes. The sizes object controls major slabs, table, beds and elevation. Wall and prop offsets, gallery, bedroom boundaries and preset text are explicit coordinates. Update these together when resizing. Verify clearances in top view.

## Future controls
createHouse() returns ground, upper, highWindows, objects and cut(camera). Named object groups are searchable. Add a child anchor in local coordinates to a group, assign a unique userData.deviceId and project its world position to the screen after controls.update(). Hammocks share a label so use distinct IDs. Keep device authentication outside the browser bundle. No smart devices are connected.

## Window and fan update
Auto lowers nearby walls to 12 cm as the camera rotates. The overhead view lowers all walls in Auto. Full preserves all modeled walls. Low uses a 48 cm outline with door gaps. Outline keeps 6 cm floor traces of the walls, with doorways clear. Searching for a window switches to Full and orients the camera outside the opening.

In house.js the wall opening arrays hold name, local horizontal center, width, sill height, head height, panel count, optional horizontal divider elevation and shade coverage fraction. Upper glazing heights are relative to the upper window group. Frames behind blinds and the sliding panel arrangement are inferred. The stair window crosses the floor datum and belongs to Ground. Measurements require field confirmation.

## Device menus
Tap a visible fan or curtain, or search for it. Searching for a curtain frames its window in Full mode. Each of the nine windows has three equal curtains numbered from left to right in the exterior search view. This is independent of the glass divisions. The terrace sliding doors have no curtain devices. These are design assumptions awaiting confirmation against installed hardware.

The menu selects one device at a time. Its buttons are disabled and the status is Not connected. The highlight identifies selection only. No simulated state, commands or network calls. Map the stable userData.deviceId on model.blinds entries and model.fans fixture groups to authenticated device records when ready. Run node check.cjs after installing dependencies.

## Living room and terrace
Search for Window ship, Living TV, Room door or Under-stair door for dedicated views. Only the threshold of the adjacent room is represented. The doors follow wall visibility. The stair run, door positions and hammock attachment points are estimated from the photos. Only the indoor hammock has a wooden stand. The TV screen and artwork are generated locally.
