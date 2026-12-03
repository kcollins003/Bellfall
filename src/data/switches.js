// Content that waits on a painting. A half-made place must never show in the live game, so what depends on a picture
// that is not painted yet stays behind a switch here, and the switch is turned when the picture is imported and checked.
/** The Reeve's Hall can be entered (needs the finished painting `bg.reevehall.0`). While false, the Reeve stands on her step outside, as before. */
export const HALL_OPEN = false;
