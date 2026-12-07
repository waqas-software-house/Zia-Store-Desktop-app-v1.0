const EDGE_PADDING = 8;
const MENU_WIDTH = 264;
const SUBMENU_WIDTH = 220;

export function getDesktopMenuPlacement(
  trigger: { left: number; right: number },
  viewportWidth: number,
  rtl: boolean,
) {
  const preferredLeft = rtl ? trigger.right - MENU_WIDTH : trigger.left;
  const left = Math.max(EDGE_PADDING, Math.min(preferredLeft, viewportWidth - MENU_WIDTH - EDGE_PADDING));
  const spaceLeft = left - EDGE_PADDING;
  const spaceRight = viewportWidth - EDGE_PADDING - left - MENU_WIDTH;
  const submenuLeft = rtl
    ? spaceLeft >= SUBMENU_WIDTH || spaceLeft >= spaceRight
    : spaceRight < SUBMENU_WIDTH && spaceLeft > spaceRight;
  return { left, submenuLeft };
}
