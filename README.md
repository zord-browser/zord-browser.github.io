# Zord Browser website

The start page, Zord Engine search and the download page for the Android app. Plain files, no build step here.

`base`, `newtab`, `search`, `engine`, `icons`, `themes` and `start.js` come from the app and are copied in, so change them there first. `web.js` is the website's own half: it keeps settings in the browser and reads the search sources that allow it.

A new Android version: put the APK in `app/` and edit `RELEASE` at the top of `app/site.js`.
