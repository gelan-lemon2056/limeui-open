(function(){
  "use strict";
  /* 公布版 / 内测版部署在同一域名下，localStorage 按源共享：
     这里给两个版本的设置各加一套命名空间，互不污染 */
  var BETA = __BETA__;
  var NS = BETA ? "liteui-beta:" : "liteui:";
