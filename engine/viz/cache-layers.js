/* cache-layers: responsive stacked layers diagram for caching/cache-1 (lesson 14.2). */
(function (root) {
  'use strict';
  var V = root.VIZLIB, C = root.VIZLIB_CAPTIONS;

  /*
   * Uses semantic HTML/CSS so all six layer labels remain readable at 14px both
   * in the sticky side column on wide screens and on 375px phones without
   * horizontal scrolling. Built strictly from the items in caching/cache-1.
   */
  V['cache-layers'] = function (u) {
    var id = u + '-cache-layers';
    var layers = [
      ['Browser cache', 'On the user\'s device; Cache-Control and ETag; avoids the network round trip for that one user.'],
      ['CDN (content delivery network)', 'Edge servers close to users; solves distance for content that is the same for everyone.'],
      ['Gateway or reverse-proxy cache', 'In front of application servers (load balancer, API gateway, Varnish or NGINX); avoids running application code.'],
      ['Application (in-process or local) cache', 'Inside process memory; no network hop; exists on one instance and disappears on restart.'],
      ['Distributed cache', 'Separate shared service (Redis or Memcached); shared by every instance; costs a network hop.'],
      ['Database cache (buffer pool, query cache)', 'Inside the database; solves disk I/O with recently used pages or query results in memory.']
    ];
    var items = '', i;
    for (i = 0; i < layers.length; i++) {
      items += '<li><strong class="cl-name">' + layers[i][0] + '</strong><span class="cl-detail">' + layers[i][1] + '</span></li>';
    }
    return '<section id="' + id + '" class="cache-layers" aria-labelledby="' + id + '-title">' +
      '<style>' +
      '#' + id + '{box-sizing:border-box;color:var(--ink);font-size:14px;line-height:1.22;max-width:100%;overflow-wrap:anywhere;}' +
      '#' + id + ' *{box-sizing:border-box;min-width:0;}' +
      '#' + id + ' h4{color:var(--ink);font-size:15px;line-height:1.2;margin:0 0 2px;}' +
      '#' + id + ' .cl-summary{color:var(--ink-dim);font-size:14px;line-height:1.25;margin:0 0 6px;}' +
      '#' + id + ' ol{counter-reset:cl-layer;list-style:none;margin:0;padding:0;display:grid;gap:7px;}' +
      '#' + id + ' li{background:var(--surface);border:1px solid var(--border);border-radius:8px;counter-increment:cl-layer;margin:0;padding:5px 10px 5px 34px;position:relative;}' +
      '#' + id + ' li:before{background:var(--accent-weak);border-radius:50%;color:var(--accent-ink);content:counter(cl-layer);font-size:14px;font-weight:700;height:20px;left:8px;line-height:20px;position:absolute;text-align:center;top:6px;width:20px;}' +
      '#' + id + ' li:not(:last-child):after{border-left:2px solid var(--accent);bottom:-4px;content:"";height:3px;left:17px;position:absolute;}' +
      '#' + id + ' li:not(:last-child) .cl-name:after{border-left:4px solid transparent;border-right:4px solid transparent;border-top:4px solid var(--accent);bottom:-8px;content:"";left:14px;position:absolute;}' +
      '#' + id + ' .cl-name{color:var(--ink);display:block;font-size:14px;font-weight:600;line-height:1.2;}' +
      '#' + id + ' .cl-detail{color:var(--ink-dim);display:block;font-size:14px;line-height:1.22;margin-top:1px;}' +
      '@media (max-width:640px){#' + id + '{font-size:14px;}#' + id + ' li{padding:5px 10px 5px 34px;}#' + id + ' li:before{left:8px;top:6px;}#' + id + ' li:not(:last-child):after{left:17px;}#' + id + ' li:not(:last-child) .cl-name:after{left:14px;}}' +
      '</style>' +
      '<h4 id="' + id + '-title">Where caches live: request path layers</h4>' +
      '<p class="cl-summary">Each layer removes load from a slower layer behind it.</p>' +
      '<ol>' + items + '</ol>' +
      '</section>';
  };
  C['cache-layers'] = 'Six cache layers from the user\'s device to inside the database. Each removes load from a slower layer behind it; a <b>hit</b> stops the request before it goes further.';
}(typeof window !== 'undefined' ? window : this));
