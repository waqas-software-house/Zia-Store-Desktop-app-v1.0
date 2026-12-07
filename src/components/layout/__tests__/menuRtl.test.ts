import { describe, expect, it } from 'vitest';
import { getDesktopMenuPlacement } from '../desktopMenuPlacement';

describe('desktop menu placement', () => {
  it('aligns the right edges in RTL and opens submenus to the left when there is room', () => {
    expect(getDesktopMenuPlacement({ left: 848, right: 912 }, 1024, true)).toEqual({ left: 648, submenuLeft: true });
  });

  it('flips the RTL submenu to the right when the menu is near the left edge', () => {
    expect(getDesktopMenuPlacement({ left: 40, right: 110 }, 1024, true)).toEqual({ left: 8, submenuLeft: false });
  });

  it('aligns left in LTR and keeps menus inside the right edge', () => {
    expect(getDesktopMenuPlacement({ left: 40, right: 110 }, 1024, false)).toEqual({ left: 40, submenuLeft: false });
    expect(getDesktopMenuPlacement({ left: 900, right: 960 }, 1024, false)).toEqual({ left: 752, submenuLeft: true });
  });
});
