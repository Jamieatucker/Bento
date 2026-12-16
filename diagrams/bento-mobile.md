# Mobile and safe areas

```mermaid
flowchart TD
  Viewport[Phone viewport 375px] --> Safe[safe-area-inset top and bottom]
  Safe --> Header[Brand + offline badge]
  Header --> Nav[Wrapping tab row 44px targets]
  Nav --> Stack[Single column Bento cells]
  Stack --> Forms[Inputs at 16px or larger]
  Forms --> Toast[Toast above home indicator]
```
