/*
 * Fake YouTube IFrame Player API used by the end-to-end tests.
 * Served in place of https://www.youtube.com/iframe_api.
 *
 * Behaves like the real API in the ways that matter here:
 *  - binds to an existing <iframe>, reads the video ID from its src
 *  - state events arrive asynchronously (like postMessage)
 *  - video time only moves while PLAYING (driven by Date.now, which Playwright's clock controls)
 *  - optional autoplay blocking: playVideo() before any user tap is refused
 * Test hooks: window.__yt (the player), player.audible, player.forcePlay(), player.videoId
 */
(function () {
  var S = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  var cfg = window.__FAKE_YT || {};
  var userTapped = false;
  document.addEventListener("pointerdown", function () { userTapped = true; }, true);
  document.addEventListener("keydown", function () { userTapped = true; }, true);

  function Player(el, opts) {
    var iframe = typeof el === "string" ? document.getElementById(el) : el;
    var m = /\/embed\/([A-Za-z0-9_-]{11})/.exec(iframe.src);
    this.videoId = m ? m[1] : null;
    this.events = (opts && opts.events) || {};
    this.state = S.UNSTARTED;
    this.t = 0;
    this.last = Date.now();
    this.muted = false;
    this.duration = cfg.duration || 120;
    this.log = [];
    window.__yt = this;
    var self = this;
    setTimeout(function () {
      if (cfg.errorCode) {
        self.events.onError && self.events.onError({ data: cfg.errorCode, target: self });
        return;
      }
      self.events.onReady && self.events.onReady({ target: self });
    }, 50);
  }

  Player.prototype._advance = function () {
    var now = Date.now();
    if (this.state === S.PLAYING) {
      this.t = Math.min(this.duration, this.t + (now - this.last) / 1000);
      if (this.t >= this.duration) {
        this.state = S.ENDED;
        var self = this;
        setTimeout(function () { self.events.onStateChange && self.events.onStateChange({ data: S.ENDED, target: self }); }, 0);
      }
    }
    this.last = now;
  };
  Player.prototype._set = function (s) {
    this._advance();
    if (this.state === s) return;
    this.state = s;
    var self = this;
    setTimeout(function () { self.events.onStateChange && self.events.onStateChange({ data: s, target: self }); }, 0);
  };
  Object.defineProperty(Player.prototype, "audible", {
    get: function () { this._advance(); return this.state === S.PLAYING && !this.muted; },
  });

  Player.prototype.getCurrentTime = function () { this._advance(); return this.t; };
  Player.prototype.getDuration = function () { return this.duration; };
  Player.prototype.getPlayerState = function () { this._advance(); return this.state; };
  Player.prototype.playVideo = function () {
    this.log.push("play");
    if (cfg.blockAutoplay && !userTapped) return; // browser refused autoplay with sound
    this._set(S.PLAYING);
  };
  Player.prototype.pauseVideo = function () {
    this.log.push("pause");
    if (this.state === S.PLAYING || this.state === S.BUFFERING) this._set(S.PAUSED);
  };
  Player.prototype.seekTo = function (s) { this._advance(); this.t = Math.max(0, Math.min(this.duration, s)); };
  Player.prototype.mute = function () { this.muted = true; };
  Player.prototype.unMute = function () { this.muted = false; };
  Player.prototype.isMuted = function () { return this.muted; };
  Player.prototype.destroy = function () {};
  /** Playback started by something other than the page's buttons. */
  Player.prototype.forcePlay = function () { this._set(S.PLAYING); };

  window.YT = { Player: Player, PlayerState: S, loaded: 1 };
  setTimeout(function () { window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(); }, 0);
})();
