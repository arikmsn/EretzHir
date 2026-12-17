// Backend address: the deployed Neon Function. For a local backend (`npm run server`)
// open the page with `?api=http://localhost:8787`.
window.EI_CONFIG = (function () {
  var m = /[?&]api=([^&]+)/.exec(location.search);
  return { api: m ? decodeURIComponent(m[1]) : "https://br-ancient-night-bhpwqjyc-game.compute.c-10.eu-central-1.aws.neon.tech" };
})();
