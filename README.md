# Guasacasa | Three.js handoff

Unzip and open dist/index.html in a WebGL 2 browser. The ready-to-run viewer works offline. No accounts, photos, remote scripts or device credentials are included. Drag to orbit, scroll or pinch to zoom, right-drag or two-finger pan. The lower room strip scrolls horizontally. Tap a room to frame it, or Overview to reset. Floors (Ground, Upper, Both) and wall height are in the settings button at the top right. The title shows at rest with the whole house in view and fades while moving or zoomed in. The background glow follows the local time of the device: blue at night and midday, orange around sunrise and sunset. Ground includes double-height windows and six fans. Upper includes two bedroom fans. Both shows both floors.

## Edit
Use Node 22+, npm install and npm run build. Reload dist/index.html. Edit house.js for the layout, details.js for the lounge, doors and ship, viewer.js for cameras, settings and the background glow, dist/index.html for the interface. The build overwrites dist/viewer.js. Three.js license is in dist.

## Scale and assumptions
One Three.js unit equals one metre. The floor plans on PDF page 5 are rotated 180° into the viewer. X increases toward the stairs, Z toward the entrance and Y upward. The enclosed footprint is 9.15 × 13.30 m. The main hall spans X −4.425 to 4.425 and Z −4 to 3.75. The rear inner face is Z 8.85. Walls generally use 150 mm. The two upper sleeping areas each measure 3.50 × 4.00 m, excluding closet and bathroom areas. The ground sleeping area measures 3.50 × 4.95 m. The kitchen has a 3.50 × 4.95 m main bay plus an appliance recess. The terrace has 6.20 m clear between the two 0.50 m posts.

Pages 7–8 set floor rise at 3.50 m, double height at 6.60 m and the gallery clear depth at 1.20 m. The stair is 0.90 m wide with 19 projecting treads at 0.27 m spacing and 20 equal rises of 0.175 m including the landing. Page 10 governs window sizes. V-1 and P-1 together span 6.00 × 3.00 m. V-3 is split around the slab into two independently shaded openings to reflect the photos. The ground bath window retains the original Entry window label and device IDs. Extra bathroom and bunk windows have no assigned motors.

These are design dimensions, not a field survey. Photos guide movable furniture, under-stair door, fans and the ship. Small recesses, frame profiles, bunk bedding, fixtures, terrace levels and entry canopy are approximate. Roof, pool and garden are omitted. Keep coordinates and room views in sync when editing.

## Future controls
createHouse() returns ground, upper, highWindows, objects and cut(camera). Add a child anchor in local coordinates to a group, assign a unique userData.deviceId and project its world position to the screen after controls.update(). Keep device authentication outside the browser bundle. No smart devices are connected.

## Window and fan update
Auto lowers nearby walls to 72 cm as the camera rotates. Looking straight down lowers all walls in Auto. Lowered walls keep a dark cap and floor-to-ceiling glass, including the terrace doors, keeps a blue cap, so every separation stays visible from above. Full preserves all modeled walls. Low uses a 48 cm outline with door gaps. Outline keeps 6 cm floor traces of the walls, with doorways clear.

In house.js the wall opening arrays hold name, local horizontal center, width, sill height, head height, panel count, optional horizontal divider elevation and shade coverage fraction. Upper glazing heights are relative to the upper window group. Frames behind blinds and the sliding panel arrangement are inferred. The stair window crosses the floor datum and belongs to Ground. Measurements require field confirmation.

## Device menus
Tap a visible fan or a window with curtains. Each of the nine curtain windows has three equal curtains that act as one device and always move together. This is independent of the glass divisions. The terrace sliding doors have no curtain devices. These are design assumptions awaiting confirmation against installed hardware.

The curtain pane shows the window. Drag in it to set how far the curtains are open, or use Open and Close. The model follows the pane. Positions are local to the page, reset on reload and are never sent to real motors, so the status says Not connected. Fan buttons are disabled. No network calls.

Each window in model.panes with userData.kind "curtain" holds one stable deviceId such as curtain.dining, a target from 0 (closed) to 1 (open) and setOpen(). Set target to show a reported position. Map these and the model.fans fixture groups to authenticated device records when ready. Run node check.cjs after installing dependencies.

## Living room and terrace
The doors follow wall visibility. Only the indoor hammock has a wooden stand. The TV screen and artwork are generated locally.
