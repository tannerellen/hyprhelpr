import { executeBash, listFiles } from "../system";
import { createModuleConfig } from "../config";

// Type definitions
/** @typedef {{}} ConfigInput */

/** @typedef {{cacheDirectory: string, cacheFile: string, directory: string, debounceDuration: number}} Config */

/** @type {Config} */
let config;

/** @type {(configInput: ConfigInput, action?: string, path?: string) => void} */
export default function load(configInput, action, path) {
  config = createModuleConfig(configInput, getDefaults());
  switch (action) {
    case "list":
      listWallpapers();
      break;
    case "set":
      if (!path) {
        return;
      }
      run(path);
      break;
    default:
      run();
  }
}

/** @type {(file?: string) => void} */
// /todo we should change the actions to set, random, list. So then the run function could change to set and create a new function for random
function run(file) {
  const monitors = getMonitors();
  createCacheDirectory();
  const cachedWallpaper = copyToCache(file || pickRandom());
  setWallpaper(monitors, cachedWallpaper);
}

/** @type {() => string} */
function pickRandom() {
  const wallpapers = getWallpapers();
  const index = Math.round(Math.random() * wallpapers.length);
  return wallpapers[index];
}

/**
 * Copies the wallpaper into the cache using a unique filename. Hyprpaper won't
 * reload a wallpaper whose path hasn't changed, so each update needs a new name.
 * A copy is also kept at a static path for tools like hyprlock that need a fixed filename.
 * @type {(file: string) => string}
 */
function copyToCache(file) {
  const staticPath = `${config.cacheDirectory}/${config.cacheFile}`;
  const cachePath = `${staticPath}-${Date.now()}`;
  // Remove previously cached wallpapers so they don't accumulate
  executeBash(`rm -f ${staticPath}-*`);
  executeBash(`cp ${config.directory}/${file} ${cachePath}`);
  executeBash(`cp ${cachePath} ${staticPath}`);
  return cachePath;
}

/** @type {(monitors: Array<string>, wallpaperToLoad: string) => void}*/
function setWallpaper(monitors, wallpaperToLoad) {

  // Don't set the wallpaper if none exists
  if (!wallpaperToLoad) {
    console.log("Missing wallpaper in cache");
    return;
  }

  for (const monitor of monitors) {
    executeBash(`hyprctl hyprpaper wallpaper "${monitor},${wallpaperToLoad}"`);
  }
}

/** @type {() => Array<string>} */
function getMonitors() {
  return JSON.parse(executeBash("hyprctl -j monitors")).map(
    (/** @type {{name: string}} */ monitor) => {
      return monitor.name;
    },
  );
}

/** @type {() => Array<string>} */
function getWallpapers() {
  return listFiles(config.directory, ["jpg", "png", "jpeg"]);
}

/** @type {() => void} */
function listWallpapers() {
  console.log(getWallpapers().join("\n"));
}

/** @type {() => void} */
function createCacheDirectory() {
  executeBash(`mkdir -p ${config.cacheDirectory}`);
}

/** @type {() => Object} */
function getDefaults() {
  const defaults = {
    cacheDirectory: "~/.cache/hyprhelpr/wallpapers",
    cacheFile: "wallpaper",
    directory: "~/Wallpapers",
  };
  return defaults;
}
