const clamp=(value,min,max)=>Math.min(Math.max(value,min),Math.max(min,max));

/**
 * Calculate a notification popover position in the same CSS-pixel coordinate
 * space used by getBoundingClientRect() and position:fixed.
 *
 * The panel is anchored to the bell's physical right edge (RTL-safe), while a
 * small pointer keeps the visual connection to the bell when viewport clamping
 * is necessary on narrow phones.
 */
export function getNotificationPanelPosition({anchor,panelHeight,viewportWidth,viewportHeight}){
 const edge=12,gap=6;
 const mobile=viewportWidth<=767;
 const width=Math.max(0,Math.min(mobile?340:360,viewportWidth-edge*2));
 const maxLeft=Math.max(edge,viewportWidth-width-edge);
 const left=width?clamp(anchor.right-width,edge,maxLeft):0;
 const center=anchor.left+anchor.width/2;
 const arrowInset=Math.min(20,width/2);
 const arrowX=width?clamp(center-left,arrowInset,width-arrowInset):0;

 const safeTop=edge,safeBottom=Math.max(safeTop+1,viewportHeight-edge);
 const measuredHeight=Number.isFinite(panelHeight)&&panelHeight>0?panelHeight:420;
 const naturalHeight=Math.min(Math.max(80,measuredHeight),520,Math.max(80,viewportHeight-edge*2));
 const below=Math.max(0,safeBottom-(anchor.bottom+gap));
 const above=Math.max(0,(anchor.top-gap)-safeTop);
 const placeAbove=below<Math.min(naturalHeight,220)&&above>below;
 const available=placeAbove?above:below;
 const maxHeight=Math.max(80,Math.min(naturalHeight,Math.max(80,available)));
 let top=placeAbove?anchor.top-gap-maxHeight:anchor.bottom+gap;
 top=clamp(top,safeTop,Math.max(safeTop,safeBottom-maxHeight));

 return {
  top:Math.round(top),
  left:Math.round(left),
  width:Math.round(width),
  maxHeight:Math.round(maxHeight),
  above:placeAbove,
  arrowX:Math.round(arrowX),
 };
}
