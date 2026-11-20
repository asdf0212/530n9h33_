// 프로젝트 상세 페이지: work/?p=<slug> 로 projects.js 의 데이터를 읽어 그림
(function () {
  // 아티팩트 빌드(window.HASH_ROUTES)에서는 work/index.html#slug 형태
  var HASH_ROUTES = window.HASH_ROUTES === true;
  var slug = HASH_ROUTES ? location.hash.slice(1) : new URLSearchParams(location.search).get("p");
  var project = (window.PROJECTS || []).filter(function (p) { return p.slug === slug; })[0];

  /* ---------- 닫기: 목록에서 왔으면 뒤로가기(스크롤·필터 유지), 아니면 목록으로 ---------- */
  document.getElementById("work-close").addEventListener("click", function (e) {
    var ref = document.referrer && new URL(document.referrer);
    var fromList = ref && ref.origin === location.origin && !/\/(work|about)\//.test(ref.pathname);
    if (fromList && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !document.body.classList.contains("more-open")) {
      document.getElementById("work-close").click();
    }
  });

  if (!project) {
    var main = document.getElementById("work");
    main.innerHTML =
      '<div class="work-missing"><p>Project not found.</p><p><a href="' + (HASH_ROUTES ? "../index.html" : "../") + '">Back to works</a></p></div>';
    return;
  }

  document.title = project.title.replace(/\n/g, " ") + " — 530n9h33";

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // 같은 폴더 기준 경로(assets/…)를 work/ 페이지 기준으로 보정
  function src(path) {
    return /^(https?:)?\/\//.test(path) || path.charAt(0) === "/" ? path : "../" + path;
  }

  function isVideo(path) {
    return /\.(mp4|webm|mov)$/i.test(path);
  }

  function mediaEl(path, alt) {
    if (isVideo(path)) {
      var v = document.createElement("video");
      v.src = src(path);
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute("muted", "");
      return v;
    }
    var img = document.createElement("img");
    img.src = src(path);
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    return img;
  }

  function isEmbed(path) {
    return /(youtu\.be|youtube\.com|vimeo\.com)\//.test(path);
  }

  function embedUrl(url) {
    var yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/);
    if (yt) return "https://www.youtube.com/embed/" + yt[1] + "?rel=0";
    // Vimeo는 background=1: 재생 버튼 없이 소리 끄고 자동 반복 (Behance에 파일 올린 것처럼)
    // 비공개 링크(vimeo.com/123/abc 또는 ?h=abc)의 해시도 유지
    var vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/);
    if (vm) {
      var h = vm[2] || (url.match(/[?&]h=([\da-f]+)/) || [])[1];
      return "https://player.vimeo.com/video/" + vm[1] + "?background=1" + (h ? "&h=" + h : "");
    }
    return url;
  }

  /* ---------- ① Hero ---------- */
  // heroMobile(세로 이미지)이 있으면 세로 화면(휴대폰 등)에서는 그걸 보여줌
  var PORTRAIT = "(orientation: portrait)";
  var heroPath = project.hero || project.thumb;
  if (heroPath && isEmbed(heroPath)) {
    // 비메오·유튜브 링크: 재생 버튼 없이 자동 반복, 화면을 꽉 채우도록 영상 비율대로 넘치게 키움 (work.css)
    var embedBox = document.getElementById("work-hero");
    var r = (project.heroRatio || "16/9").split("/");
    embedBox.style.setProperty("--hero-ratio", r[0] / (r[1] || 1));
    var hf = document.createElement("iframe");
    hf.src = embedUrl(heroPath);
    hf.title = project.title.replace(/\n/g, " ") + " video";
    hf.allow = "autoplay; fullscreen; picture-in-picture";
    hf.tabIndex = -1;
    embedBox.appendChild(hf);
    if (window.watchMedia) window.watchMedia(embedBox, hf);   // 불러오는 동안 l0ad1n9…
  } else if (heroPath) {
    var heroBox = document.getElementById("work-hero");
    var heroMedia;
    if (project.heroMobile && isVideo(heroPath)) {
      heroMedia = mediaEl(window.matchMedia(PORTRAIT).matches ? project.heroMobile : heroPath, "");
      heroBox.appendChild(heroMedia);
    } else {
      heroMedia = mediaEl(heroPath, "");
      if (project.heroMobile) {
        var pic = document.createElement("picture");
        var source = document.createElement("source");
        source.media = PORTRAIT;
        source.srcset = src(project.heroMobile);
        pic.append(source, heroMedia);
        heroBox.appendChild(pic);
      } else {
        heroBox.appendChild(heroMedia);
      }
    }
    if (heroMedia.tagName === "IMG") heroMedia.loading = "eager";
    if (window.watchMedia) window.watchMedia(heroBox, heroMedia);   // 불러오는 동안 l0ad1n9…
  } else {
    document.getElementById("work-hero").classList.add("is-placeholder");   // 이미지 준비 전 임시 화면
  }

  /* ---------- ② Overview ---------- */
  document.getElementById("work-title").textContent = project.title.replace(/\n/g, " ");

  var info = document.getElementById("work-info");
  function row(label, value, cls) {
    var r = el("div", cls);
    r.append(el("dt", null, label), el("dd", null, value));
    info.appendChild(r);
  }
  (project.info || []).forEach(function (pair) { row(pair[0], pair[1], "is-meta"); });
  if (project.en) row("EN", project.en);
  if (project.kr) row("KR", project.kr);

  /* ---------- ③ Board ---------- */
  var board = document.getElementById("work-board");

  function block(item) {
    if (item.text) return el("p", "board-text", item.text);

    var box = el("div", "board-media");
    if (item.embed) {
      box.style.aspectRatio = item.ratio || "16/9";
      var f = document.createElement("iframe");
      f.src = embedUrl(item.embed);
      f.title = project.title + " video";
      f.loading = "lazy";
      f.allow = "autoplay; fullscreen; picture-in-picture";
      f.allowFullscreen = true;
      box.appendChild(f);
      return box;
    }

    var path = item.image || item.video;
    box.style.aspectRatio = item.ratio || "16/9";   // 파일이 없을 때 자리 비율
    if (path) {
      var m = mediaEl(path, item.alt);
      box.appendChild(m);
      if (window.watchMedia) window.watchMedia(box, m);
    } else {
      box.classList.add("is-placeholder");
    }
    return box;
  }

  (project.board || []).forEach(function (item) {
    if (item.row) {
      var r = el("div", "board-row");
      r.style.setProperty("--n", Math.min(item.row.length, 2));   // 최대 2단
      if (item.row.length > 2) {
        // 3개 이상: 비율이 달라도 높이가 같도록 각 칸 폭을 비율대로 나눔, 휴대폰에서도 한 줄 유지
        r.classList.add("board-row--fit");
        r.style.gridTemplateColumns = item.row.map(function (c) {
          var q = (c.ratio || "16/9").split("/");
          return (q[0] / (q[1] || 1)) + "fr";
        }).join(" ");
      }
      item.row.forEach(function (child) { r.appendChild(block(child)); });
      board.appendChild(r);
    } else {
      board.appendChild(block(item));
    }
  });
  if (!board.children.length) board.remove();
})();
