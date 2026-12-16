# Bento PWA

```mermaid
flowchart TD
  User[User on phone or laptop] --> HTML[index.html relative paths]
  HTML --> Manifest[manifest.json]
  HTML --> App[React Bento shell]
  App --> SW[sw.js service worker]
  SW --> Cache[Precached shell and icons]
  App --> IDB[(IndexedDB FinanceTrackerDB)]
  Manifest --> Install[Add to Home Screen]
  Install --> Offline[Standalone offline use]
  Cache --> Offline
  IDB --> Offline
```
