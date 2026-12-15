(function (root) {
  "use strict";

  var Catalog = root.SnowTracksCatalog;
  var Levels = root.SnowTracksLevels;
  var Stories = root.SnowTracksStories;
  var Sound = root.SnowTracksSound;
  var World3D = root.SnowTracksWorld3D;
  if (!Catalog || !Levels || !World3D) return;

  var SAVE_KEY = "clayplay.snowtracks.save.v1";

  function loadSave() {
    var def = {
      currentLevel: 1,
      completed: [],
      metSpecies: ["fawn"],
      solvedStories: [],
      woodStock: 5,
      builtStructures: [],
    };
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      var completed = Array.isArray(parsed.completed) ? parsed.completed : [];
      var hasWood = typeof parsed.woodStock === "number" && !isNaN(parsed.woodStock);
      return {
        currentLevel: Math.max(1, Math.min(Levels.COUNT, Number(parsed.currentLevel) || 1)),
        completed: completed,
        metSpecies: Array.isArray(parsed.metSpecies) && parsed.metSpecies.length ? parsed.metSpecies : ["fawn"],
        solvedStories: Array.isArray(parsed.solvedStories) ? parsed.solvedStories : [],
        woodStock: hasWood ? Math.max(0, Math.floor(parsed.woodStock)) : 5 + completed.length * 2,
        builtStructures: Array.isArray(parsed.builtStructures) ? parsed.builtStructures : [],
      };
    } catch (e) {
      return def;
    }
  }

  function writeSave(s) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) {}
  }

  var save = loadSave();

  // DOM Elements
  var elApp = document.getElementById("app");
  var elCanvas = document.getElementById("snow-canvas");
  var elHud = document.getElementById("hud");
  var elHudLevel = document.getElementById("hud-level-label");
  var elHudGuideCount = document.getElementById("hud-guide-count");
  var elTicket = document.getElementById("mission-ticket");
  var elHint = document.getElementById("hint-banner");

  var elHideToolbar = document.getElementById("hide-toolbar");
  var elBtnHiderSprint = document.getElementById("btn-hider-sprint");
  var elBtnHiderDecoy = document.getElementById("btn-hider-decoy");
  var elBtnHiderCover = document.getElementById("btn-hider-cover");
  var elBtnHiderDone = document.getElementById("btn-hider-done");

  var elYardToolbar = document.getElementById("yard-toolbar");
  var elYardWoodBadge = document.getElementById("yard-wood-badge");
  var elYardBuildList = document.getElementById("yard-build-list");

  var elStartScreen = document.getElementById("start-screen");
  var elStartSub = document.getElementById("start-subtitle");
  var elBtnStart = document.getElementById("btn-start");
  var elBtnStartText = document.getElementById("btn-start-text");

  var elPauseModal = document.getElementById("pause-modal");
  var elPauseInfo = document.getElementById("pause-level-info");

  var elWinModal = document.getElementById("win-modal");
  var elWinKicker = document.getElementById("win-kicker");
  var elWinTitle = document.getElementById("win-title");
  var elWinDesc = document.getElementById("win-desc");
  var elWinStrip = document.getElementById("win-rescued-strip");
  var elWinShareWrap = document.getElementById("win-share-wrap");
  var elWinShareInput = document.getElementById("win-share-input");
  var elBtnWinStory = document.getElementById("btn-win-story");
  var elBtnNextLevel = document.getElementById("btn-next-level");

  var elLevelsModal = document.getElementById("levels-modal");
  var elLevelsContainer = document.getElementById("levels-container");

  var elStoryModal = document.getElementById("story-modal");
  var elStoryBadge = document.getElementById("story-badge");
  var elStoryTitle = document.getElementById("story-title");
  var elStoryCluesList = document.getElementById("story-clues-list");
  var elDetectivePanel = document.getElementById("detective-panel");
  var elDetectiveQuestion = document.getElementById("detective-question");
  var elDetectiveSuspects = document.getElementById("detective-suspects");
  var elDetectiveFeedback = document.getElementById("detective-feedback");
  var elTheaterStage = document.getElementById("theater-stage");
  var elTheaterSvgBox = document.getElementById("theater-svg-box");
  var elTheaterStepTitle = document.getElementById("theater-step-title");
  var elTheaterPageInd = document.getElementById("theater-page-indicator");
  var elTheaterCaption = document.getElementById("theater-caption");
  var elStoryLockedTip = document.getElementById("story-locked-tip");

  var elHideModal = document.getElementById("hide-modal");
  var elHideSpeciesPicker = document.getElementById("hide-species-picker");
  var elHideCodeInput = document.getElementById("hide-code-input");
  var elHidePresetsRow = document.getElementById("hide-presets-row");

  var elHandoffModal = document.getElementById("handoff-modal");
  var elHandoffCodeOut = document.getElementById("handoff-code-output");

  var elGuideModal = document.getElementById("guide-modal");
  var elGuideTabs = document.getElementById("guide-tabs");
  var elGuideCanvas = document.getElementById("guide-canvas");
  var elGuidePinyin = document.getElementById("guide-pinyin");
  var elGuideName = document.getElementById("guide-animal-name");
  var elGuideEn = document.getElementById("guide-en");
  var elGuideSvg = document.getElementById("guide-track-svg");
  var elGuideTrackTitle = document.getElementById("guide-track-title");
  var elGuideGait = document.getElementById("guide-gait-tip");
  var elGuideFact = document.getElementById("guide-fact");

  var elBtnZoom = document.getElementById("btn-zoom");
  var elZoomLabel = document.getElementById("zoom-label");
  var elBtnMute = document.getElementById("btn-mute");

  var world = null;
  var guideViewer = null;
  var activeLevelNum = save.currentLevel;
  var activeLevelData = null;
  var playing = false;
  var selectedGuideSpecies = "fawn";
  var hintTimer = null;

  // Story Theater & Detective runtime state
  var theaterFrameIdx = 0;
  var detectiveSolvedInSession = {};

  // Parent-Child Hide & Seek runtime state
  var hideChoiceSpecies = "fox";
  var hideChoiceWeather = 0;
  var activeHidePuzzle = null;
  var activeHideShareCode = "";

  var COVER_LABELS = {
    mound: "圆雪包",
    log: "空心倒木",
    stump: "积雪树桩",
  };

  function showHint(msg, durationMs) {
    if (!msg) return;
    elHint.textContent = msg;
    elHint.hidden = false;
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      elHint.hidden = true;
    }, durationMs || 4400);
  }

  function setHiderToolbarVisible(visible) {
    elHideToolbar.hidden = !visible;
    if (visible) {
      elApp.classList.add("hider-active");
      setYardToolbarVisible(false);
    } else {
      elApp.classList.remove("hider-active");
    }
  }

  function setYardToolbarVisible(visible) {
    if (!elYardToolbar) return;
    elYardToolbar.hidden = !visible;
    if (visible) elApp.classList.add("yard-active");
    else elApp.classList.remove("yard-active");
  }

  function closeAllModals() {
    elPauseModal.hidden = true;
    elWinModal.hidden = true;
    elLevelsModal.hidden = true;
    elGuideModal.hidden = true;
    elStoryModal.hidden = true;
    elHideModal.hidden = true;
    elHandoffModal.hidden = true;
  }

  function copyShareCode(inputEl, btnEl) {
    var txt = inputEl ? inputEl.value : "";
    if (!txt) return;
    function markCopied() {
      if (!btnEl) return;
      var orig = btnEl.textContent;
      btnEl.textContent = "✓ 已复制";
      setTimeout(function () {
        btnEl.textContent = orig;
      }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(markCopied).catch(function () {
        inputEl.select();
        try { document.execCommand("copy"); } catch (e) {}
        markCopied();
      });
    } else {
      inputEl.select();
      try { document.execCommand("copy"); } catch (e) {}
      markCopied();
    }
  }

  function updateMuteUI() {
    var m = Sound ? Sound.isMuted() : false;
    elBtnMute.textContent = m ? "🔇" : "🔊";
    elBtnMute.setAttribute("aria-label", m ? "声音已关，点击开启" : "声音已开，点击静音");
  }

  function updateZoomUI() {
    if (!world) return;
    var far = world.isFarView();
    elBtnZoom.setAttribute("aria-pressed", far ? "true" : "false");
    elZoomLabel.textContent = far ? "近景看印" : "远景看烟";
  }

  function updateGuideCountUI() {
    elHudGuideCount.textContent = save.metSpecies.length + "/" + Catalog.LIST.length;
  }

  function isDetectiveSolved(lvlId) {
    return !!detectiveSolvedInSession[lvlId] || save.solvedStories.indexOf(lvlId) !== -1;
  }

  // ==================== Cabin Yard Homestead & Winter Solstice Night ====================
  function renderYardToolbar() {
    if (!elYardToolbar || !elYardBuildList) return;
    if (elYardWoodBadge) {
      elYardWoodBadge.textContent = "🪵 柴火 " + save.woodStock;
    }
    elYardBuildList.innerHTML = "";
    var st = world ? world.getState() : null;
    var defs = Catalog.YARD_BUILDINGS || [];

    defs.forEach(function (b) {
      var isBuilt = save.builtStructures.indexOf(b.id) !== -1;
      var btn = document.createElement("button");
      btn.type = "button";

      if (!isBuilt) {
        var canAfford = save.woodStock >= b.cost;
        btn.className = "ink-btn yard-build-btn" + (canAfford ? " can-build" : " need-wood");
        btn.title = b.desc;
        btn.textContent = b.icon + " " + b.name + " · " + b.cost + "🪵";
        btn.addEventListener("click", function () {
          tryBuildYardStructure(b);
        });
      } else if (b.unlocksSolstice) {
        var solOn = !!(st && st.solsticeActive);
        btn.className = "ink-btn yard-build-btn solstice-btn" + (solOn ? " active" : "");
        btn.title = "点亮雪院六盏暖灯笼，开启冬至灯笼夜欢聚圆舞！";
        btn.textContent = solOn ? "☀️ 回到晴日雪院" : "🏮 开启冬至灯笼夜";
        btn.addEventListener("click", function () {
          toggleYardSolstice();
        });
      } else if (b.visitor) {
        var vMeta = Catalog.byId(b.visitor);
        var resident = null;
        if (st && st.animals) {
          for (var i = 0; i < st.animals.length; i++) {
            if (st.animals[i].meta.id === b.visitor) {
              resident = st.animals[i];
              break;
            }
          }
        }
        if (resident && resident.state === "hiding") {
          btn.className = "ink-btn yard-build-btn visitor-waiting";
          btn.title = "顺着" + b.name + "旁的新鲜" + vMeta.trackTitle + "去松林迎接" + vMeta.name + "！";
          btn.textContent = "🐾 顺脚印迎" + vMeta.name;
          btn.addEventListener("click", function () {
            if (Sound) {
              Sound.unlock();
              if (Sound.clue) Sound.clue();
              else Sound.click();
            }
            showHint(
              "✨ 快看「" + b.name + "」旁有一串新鲜的" + vMeta.trackTitle + "，顺着脚印走进松林就能迎接" + vMeta.name + "啦！",
              5200
            );
          });
        } else {
          btn.className = "ink-btn yard-build-btn built-done";
          btn.title = "呼唤" + vMeta.name + "回到" + b.name + "旁玩耍";
          btn.textContent = b.icon + " " + vMeta.name + " ✓";
          btn.addEventListener("click", function () {
            if (Sound) {
              Sound.unlock();
              Sound.animal(vMeta.soundType);
            }
            if (resident) {
              resident.state = "yard";
              resident.goalX = b.pos[0] + 0.3;
              resident.goalZ = b.pos[1] + 1.1;
              resident.wanderTimer = 5.0;
              showHint(vMeta.name + "听到呼唤，蹦蹦跳跳跑回你搭的「" + b.name + "」旁玩耍啦！", 4200);
            } else {
              openGuide(vMeta.id);
            }
          });
        }
      }

      elYardBuildList.appendChild(btn);
    });
  }

  function tryBuildYardStructure(bDef) {
    if (!world || !bDef) return;
    var st = world.getState();
    if (st.mode !== "yard") return;
    if (save.builtStructures.indexOf(bDef.id) !== -1) return;

    if (Sound) Sound.unlock();
    if (save.woodStock < bDef.cost) {
      if (Sound) Sound.click();
      showHint(
        "🪵 营造「" + bDef.name + "」需要 " + bDef.cost + " 捆干柴（当前 " + save.woodStock + " 捆），去雪院松林里捡几捆木柴或闯关都能获得哦！",
        4800
      );
      return;
    }

    save.woodStock -= bDef.cost;
    save.builtStructures.push(bDef.id);
    writeSave(save);

    var res = world.constructYardBuilding(bDef.id);
    renderYardToolbar();
    renderMissionTicket(world.getState().animals);

    if (res && res.spawnedVisitor) {
      showHint(
        "🎉 建成「" + bDef.name + "」！快看建筑旁踩出了一串新鲜的" +
          res.spawnedVisitor.trackTitle +
          "，顺着脚印去松林迎接新访客「" + res.spawnedVisitor.name + "」吧！",
        6000
      );
    } else if (bDef.unlocksSolstice) {
      showHint(
        "🏮 建成「" + bDef.name + "」！全关卡木屋炉火与炊烟永久更旺，快点下方「开启冬至灯笼夜」点亮雪院庆典吧！",
        5800
      );
    } else if (bDef.visitor) {
      var vm = Catalog.byId(bDef.visitor);
      showHint("🎉 建成「" + bDef.name + "」！" + vm.name + "开心极了，正跑回它的专属小窝呢！", 4800);
    }
  }

  function toggleYardSolstice() {
    if (!world || world.getState().mode !== "yard") return;
    if (Sound) Sound.unlock();
    var on = world.setSolsticeNight();
    renderYardToolbar();
    renderMissionTicket(world.getState().animals);
    showHint(
      on
        ? "🏮 冬至灯笼夜点亮啦！六盏暖灯映亮白雪，烟囱连吐烟圈，小动物们围着庭院欢快跳起圆舞曲！"
        : "☀️ 雪院回到清朗晴日，小动物们各自回小窝附近散步晒太阳啦。",
      5400
    );
  }

  function renderMissionTicket(animals) {
    elTicket.innerHTML = "";
    if (!world || !activeLevelData) return;
    var st = world.getState();

    if (st.mode === "yard") {
      var hidingVisitors = (animals || []).filter(function (a) {
        return a.state === "hiding";
      });
      if (hidingVisitors.length > 0) {
        hidingVisitors.forEach(function (a) {
          var vChip = document.createElement("button");
          vChip.type = "button";
          vChip.className = "ticket-item ticket-story-btn";
          vChip.title = "点击打开足迹图鉴认识新访客 " + a.meta.name;
          vChip.innerHTML =
            '<span class="ticket-track-icon">' + a.meta.svgTrack + "</span>" +
            "<span>新访客：" + a.meta.name + " · " + a.meta.clueShort + "</span>";
          vChip.addEventListener("click", function () {
            if (Sound) Sound.click();
            openGuide(a.meta.id);
          });
          elTicket.appendChild(vChip);
        });
        var vCall = document.createElement("span");
        vCall.className = "ticket-home-call";
        vCall.textContent = "🐾 顺着新建筑旁延伸的脚印去松林迎接它！";
        elTicket.appendChild(vCall);
        return;
      }

      var yardSpan = document.createElement("span");
      yardSpan.className = "ticket-home-call";
      yardSpan.textContent = st.solsticeActive
        ? "🏮 冬至灯笼夜庆典中 · 六盏暖灯齐亮，点小动物可邀它跟队共舞！"
        : "🏡 暖屋雪院（家园 " + save.builtStructures.length + "/4）：捡木柴盖新家迎访客，点喂鸟台撒松子";
      elTicket.appendChild(yardSpan);
      return;
    }

    if (st.mode === "hide_setup" && st.hider) {
      var hiderSpan = document.createElement("span");
      hiderSpan.className = "ticket-home-call";
      hiderSpan.textContent =
        "🙈 出题回合：带「" + st.hider.meta.name + "」踩脚印进松林，选好地点点下方「就藏在这里！」";
      elTicket.appendChild(hiderSpan);
      return;
    }

    if (st.mode === "hide_seek") {
      var targetA = animals && animals[0];
      var found = targetA && targetA.state !== "hiding";
      var mysBtn = document.createElement("button");
      mysBtn.type = "button";
      mysBtn.className = "ticket-item" + (found ? " done" : " ticket-story-btn");
      if (found) {
        mysBtn.innerHTML =
          '<span class="ticket-track-icon">' + targetA.meta.svgTrack + "</span>" +
          "<span>找到 " + targetA.meta.name + " 啦 ✓</span>";
      } else {
        mysBtn.innerHTML = "<span>🕵️ 神秘伙伴 · 看地上脚印点我对照图鉴猜是谁！</span>";
      }
      mysBtn.addEventListener("click", function () {
        if (Sound) Sound.click();
        openGuide(found ? targetA.meta.id : undefined);
      });
      elTicket.appendChild(mysBtn);

      if (found) {
        var seekHome = document.createElement("span");
        seekHome.className = "ticket-home-call";
        seekHome.textContent = "🏡 顺着炊烟领它回暖木屋吧！";
        elTicket.appendChild(seekHome);
      }
      return;
    }

    // Story Theater / Detective Clue Chip (Chapter 4, Chapter 5 & any level with clues)
    if (st.clues && st.clues.length > 0) {
      var foundClues = st.clues.filter(function (c) { return c.found; }).length;
      var totalClues = st.clues.length;
      var allClues = foundClues >= totalClues;
      var storyMeta = Stories ? Stories.byLevel(activeLevelData.id) : null;
      var needsDetective = storyMeta && storyMeta.detective && !isDetectiveSolved(activeLevelData.id);

      var storyChip = document.createElement("button");
      storyChip.type = "button";
      storyChip.className = "ticket-item ticket-story-btn" + (allClues && !needsDetective ? " ready" : "");
      storyChip.textContent = !allClues
        ? ("🔍 线索 " + foundClues + "/" + totalClues + " · 速写本")
        : needsDetective
        ? "🕵️ 线索齐啦 · 点我指认！"
        : "🎭 雪地剧场 ✓";
      storyChip.addEventListener("click", function () {
        if (Sound) Sound.click();
        openStoryModal();
      });
      elTicket.appendChild(storyChip);
    }

    var allFound = animals.length > 0 && animals.every(function (a) {
      return a.state !== "hiding";
    });

    animals.forEach(function (a) {
      var done = a.state !== "hiding";
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "ticket-item" + (done ? " done" : "");
      chip.title = "点击打开足迹图鉴对照 " + a.meta.name;
      chip.innerHTML =
        '<span class="ticket-track-icon">' + a.meta.svgTrack + "</span>" +
        "<span>" + a.meta.name + (done ? " ✓" : " · " + a.meta.clueShort) + "</span>";
      chip.addEventListener("click", function () {
        if (Sound) Sound.click();
        openGuide(a.meta.id);
      });
      elTicket.appendChild(chip);
    });

    if (allFound) {
      var homeCall = document.createElement("span");
      homeCall.className = "ticket-home-call";
      homeCall.textContent = "🏡 顺着炊烟回暖木屋吧！";
      elTicket.appendChild(homeCall);
    }
  }

  function startLevel(num, enterPlay) {
    activeLevelNum = num;
    if (num > 0) {
      save.currentLevel = num;
      writeSave(save);
    }
    setHiderToolbarVisible(false);
    setYardToolbarVisible(Boolean(enterPlay && num === 0));
    activeLevelData = Levels.build(num);
    if (world) {
      world.toggleFarView(false);
      world.loadLevel(activeLevelData, save.metSpecies, { built: save.builtStructures });
      updateZoomUI();
      if (num === 0) renderYardToolbar();
      renderMissionTicket(world.getState().animals);
    }

    elHudLevel.textContent = num === 0 ? "暖屋雪院" : "第 " + num + " 关";
    updateGuideCountUI();

    if (enterPlay) {
      playing = true;
      elStartScreen.hidden = true;
      closeAllModals();
      elHud.hidden = false;
      showHint(activeLevelData.subtitle, 5400);
    } else {
      elStartSub.textContent =
        "当前进度：第 " + save.currentLevel + " 关《" + activeLevelData.title + "》—— " + activeLevelData.subtitle;
    }
  }

  function onClueFound(clue, allClues) {
    if (!world) return;
    renderMissionTicket(world.getState().animals);
    var foundCount = allClues.filter(function (c) { return c.found; }).length;
    if (foundCount >= allClues.length) {
      if (Sound && Sound.theater) Sound.theater();
      showHint("✨ 集齐全部现场线索！【" + clue.title + "】正在打开雪地剧场速写本…", 4500);
      setTimeout(function () {
        if (playing && elWinModal.hidden) {
          theaterFrameIdx = 0;
          openStoryModal();
        }
      }, 480);
    } else {
      showHint("🔍 发现线索（" + foundCount + "/" + allClues.length + "）" + clue.title + "：" + clue.detail, 5000);
    }
  }

  function onRescueAnimal(meta, allAnimals) {
    if (save.metSpecies.indexOf(meta.id) === -1) {
      save.metSpecies.push(meta.id);
      writeSave(save);
      updateGuideCountUI();
    }
    renderMissionTicket(allAnimals);
    var st = world ? world.getState() : null;
    if (st && st.mode === "yard") {
      renderYardToolbar();
      showHint(
        "🎉 新访客「" + meta.name + "」正式入住暖屋雪院并收录进 3D 足迹图鉴啦！现在正开心地跟在你身后呢！",
        5800
      );
      return;
    }
    if (st && st.mode === "hide_seek") {
      showHint("🎉 太棒啦！藏在林间的小动物正是「" + meta.name + "」！快顺着炊烟领它回暖木屋吧！", 5200);
      return;
    }
    var remaining = allAnimals.filter(function (a) {
      return a.state === "hiding";
    }).length;
    if (remaining === 0) {
      showHint("找到 " + meta.name + " 啦！伙伴都齐了，抬头看炊烟飘来的方向回小木屋吧！", 5200);
    } else {
      showHint("找到 " + meta.name + " 啦！它正踩着你的脚印跟在身后，还有 " + remaining + " 位伙伴。", 4200);
    }
  }

  function onLevelComplete(lvl, summary) {
    var isHideSeek = summary && summary.mode === "hide_seek";
    elWinStrip.innerHTML = "";
    var st = world.getState();

    // Award +2 homestead firewood bundles on every completed mission or Hide & Seek round!
    save.woodStock = (save.woodStock || 0) + 2;

    if (isHideSeek) {
      writeSave(save);
      elWinKicker.textContent = "亲子雪原藏踪 · 寻踪大成功";
      elWinTitle.textContent = "小侦探顺利找回藏踪伙伴！";
      var secs = summary.seekSeconds || 12;
      var decs = summary.decoysChecked || 0;
      elWinDesc.textContent =
        "本次寻踪用时 " + secs + " 秒" +
        (decs > 0 ? "，沿途识破了 " + decs + " 处迷惑假岔路" : "，一眼认准真脚印没有走弯路") +
        "，成功把伙伴领回暖洋洋的壁炉边！（获赠 2 捆雪院营造干柴 🪵）";
      if (activeHideShareCode) {
        elWinShareInput.value = activeHideShareCode;
        elWinShareWrap.hidden = false;
      } else {
        elWinShareWrap.hidden = true;
      }
      elBtnWinStory.hidden = true;
      elBtnNextLevel.textContent = "🔄 换人来藏，再来一局！›";
    } else {
      if (lvl.id > 0 && save.completed.indexOf(lvl.id) === -1) {
        save.completed.push(lvl.id);
      }
      if (lvl.id > 0 && lvl.id < Levels.COUNT) {
        save.currentLevel = lvl.id + 1;
      }
      writeSave(save);

      elWinKicker.textContent = "木屋暖灯亮起 · 炊烟袅袅";
      elWinTitle.textContent = lvl.id === Levels.COUNT ? "二十七关冬日寻踪圆满通关！" : "第 " + lvl.id + " 关 · 平安归家！";
      elWinDesc.textContent =
        "木门推开，壁炉暖洋洋，小动物们围在火边烤干绒毛，烟囱噗噗吐出了欢快的烟圈。（获赠 2 捆雪院营造干柴 🪵）";
      elWinShareWrap.hidden = true;

      var hasStory = Stories && !!Stories.byLevel(lvl.id);
      elBtnWinStory.hidden = !hasStory;

      if (lvl.id >= Levels.COUNT) {
        elBtnNextLevel.textContent = "去暖屋雪院盖新家和大家玩 ›";
      } else {
        elBtnNextLevel.textContent = "下一关（第 " + (lvl.id + 1) + " 关）›";
      }
    }

    st.animals.forEach(function (a) {
      var badge = document.createElement("div");
      badge.className = "rescued-badge";
      badge.innerHTML =
        '<span class="ticket-track-icon">' + a.meta.svgTrack + "</span>" +
        "<span>" + a.meta.name + " · " + a.meta.trackTitle + "</span>";
      elWinStrip.appendChild(badge);
      selectedGuideSpecies = a.meta.id;
    });

    setTimeout(function () {
      elWinModal.hidden = false;
    }, 650);
  }

  // ==================== Snow Story Theater & Detective Modal ====================
  function renderTheaterFrame(story) {
    if (!story || !story.frames || !story.frames.length) return;
    theaterFrameIdx = Math.max(0, Math.min(story.frames.length - 1, theaterFrameIdx));
    var fr = story.frames[theaterFrameIdx];
    elTheaterSvgBox.innerHTML = fr.svg;
    elTheaterStepTitle.textContent = fr.step;
    elTheaterPageInd.textContent = (theaterFrameIdx + 1) + "/" + story.frames.length;
    elTheaterCaption.textContent = fr.caption;
    document.getElementById("btn-theater-prev").disabled = theaterFrameIdx === 0;
    document.getElementById("btn-theater-next").disabled = theaterFrameIdx === story.frames.length - 1;
  }

  function openStoryModal() {
    if (!world || !activeLevelData || !Stories) return;
    var story = Stories.byLevel(activeLevelData.id);
    if (!story) return;
    var st = world.getState();

    elStoryBadge.textContent = story.badge || "雪地剧场 · 现场速写本";
    elStoryTitle.textContent = "《" + story.title + "》";

    // 1. Render Clues Checklist
    elStoryCluesList.innerHTML = "";
    var clues = st.clues || [];
    var allCluesFound = clues.length === 0 || clues.every(function (c) { return c.found; });
    var anyAnimalRescued = st.animals.some(function (a) { return a.state !== "hiding"; });

    clues.forEach(function (c, i) {
      var row = document.createElement("div");
      row.className = "clue-row" + (c.found ? " found" : "");
      row.innerHTML =
        "<span>" + (c.found ? "✅" : "🔎") + "</span>" +
        "<div><b>线索 " + (i + 1) + "：" + (c.found ? c.title : "雪原待发现线索") + "</b>" +
        "<p>" + (c.found ? c.detail : "顺着小木屋附近的脚印走近金色圆环即可记录。") + "</p></div>";
      elStoryCluesList.appendChild(row);
    });

    // 2. Detective Suspect Lineup (if this level is a Detective Case)
    var det = story.detective;
    var solved = !det || isDetectiveSolved(activeLevelData.id) || (anyAnimalRescued && allCluesFound && st.completed);

    if (det && (allCluesFound || anyAnimalRescued)) {
      elDetectivePanel.hidden = false;
      elDetectiveQuestion.textContent = det.question;
      elDetectiveSuspects.innerHTML = "";
      elDetectiveFeedback.hidden = !isDetectiveSolved(activeLevelData.id);
      if (isDetectiveSolved(activeLevelData.id)) {
        elDetectiveFeedback.textContent = det.solvedHint;
      }

      det.suspects.forEach(function (sus) {
        var sp = Catalog.byId(sus.species);
        var btn = document.createElement("button");
        btn.type = "button";
        var isRight = sus.species === det.answer;
        btn.className = "suspect-btn" + (isDetectiveSolved(activeLevelData.id) && isRight ? " correct" : "");
        btn.innerHTML =
          '<span class="suspect-svg">' + sp.svgTrack + "</span>" +
          "<span>" + sp.name + "</span>";
        btn.addEventListener("click", function () {
          elDetectiveFeedback.hidden = false;
          if (isRight) {
            btn.classList.add("correct");
            detectiveSolvedInSession[activeLevelData.id] = true;
            if (save.solvedStories.indexOf(activeLevelData.id) === -1) {
              save.solvedStories.push(activeLevelData.id);
              writeSave(save);
            }
            if (Sound && Sound.theater) Sound.theater();
            elDetectiveFeedback.textContent = "🎉 " + sus.reasonRight;
            elTheaterStage.hidden = false;
            elStoryLockedTip.hidden = true;
            theaterFrameIdx = 0;
            renderTheaterFrame(story);
            renderMissionTicket(st.animals);
          } else {
            btn.classList.add("wrong");
            if (Sound) Sound.click();
            elDetectiveFeedback.textContent = "💡 " + sus.reasonWrong;
          }
        });
        elDetectiveSuspects.appendChild(btn);
      });
    } else {
      elDetectivePanel.hidden = true;
    }

    // 3. 3-Act Flip-Book Theater visibility
    var canShowTheater = (allCluesFound || st.completed) && (!det || solved);
    if (canShowTheater) {
      elTheaterStage.hidden = false;
      elStoryLockedTip.hidden = true;
      renderTheaterFrame(story);
    } else {
      elTheaterStage.hidden = true;
      elStoryLockedTip.hidden = false;
      elStoryLockedTip.textContent = !allCluesFound
        ? "在雪原上找齐全部金色圆环线索，就能解锁三幕清线绘本剧场重现当时发生了什么！"
        : "从上方三位嫌疑小访客里指认出正确伙伴，即可翻开三幕绘本剧场！";
    }

    elStoryModal.hidden = false;
  }

  // ==================== Parent-Child Hide & Seek Flow ====================
  function renderHideModalOptions() {
    elHideSpeciesPicker.innerHTML = "";
    Catalog.LIST.forEach(function (sp) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hide-sp-btn" + (sp.id === hideChoiceSpecies ? " selected" : "");
      btn.innerHTML =
        '<span class="ticket-track-icon">' + sp.svgTrack + "</span>" +
        "<span>" + sp.name + "</span>";
      btn.addEventListener("click", function () {
        if (Sound) Sound.click();
        hideChoiceSpecies = sp.id;
        renderHideModalOptions();
      });
      elHideSpeciesPicker.appendChild(btn);
    });

    var weatherBtns = elHideModal.querySelectorAll(".weather-opt");
    weatherBtns.forEach(function (wb) {
      var w = Number(wb.getAttribute("data-weather")) || 0;
      if (w === hideChoiceWeather) wb.classList.add("selected");
      else wb.classList.remove("selected");
    });

    elHidePresetsRow.innerHTML = "";
    if (Stories && Stories.PRESETS) {
      Stories.PRESETS.forEach(function (pr) {
        var pBtn = document.createElement("button");
        pBtn.type = "button";
        pBtn.className = "ink-btn secondary-btn";
        pBtn.textContent = "🌲 " + pr.title;
        pBtn.addEventListener("click", function () {
          if (Sound) {
            Sound.unlock();
            Sound.click();
          }
          var code = Stories.encodeHidePuzzle(pr.puzzle);
          beginHideSeekWithPuzzle(pr.puzzle, code);
        });
        elHidePresetsRow.appendChild(pBtn);
      });
    }
  }

  function openHideModal() {
    closeAllModals();
    renderHideModalOptions();
    elHideModal.hidden = false;
  }

  function beginHideSetup() {
    if (!world) return;
    var seed = 1000 + Math.floor(Math.random() * 50000);
    var arena = Levels.buildHideArena(seed, hideChoiceWeather);
    activeLevelData = arena;
    world.toggleFarView(false);
    world.startHideSetup(arena, { species: hideChoiceSpecies });
    updateZoomUI();

    var st = world.getState();
    elBtnHiderSprint.setAttribute("aria-pressed", "false");
    elBtnHiderSprint.textContent = "🏃 大步快跑：关";
    elBtnHiderDecoy.textContent = "🐾 留假岔路 (0/3)";
    elBtnHiderCover.textContent = "⛺ 藏进：" + (COVER_LABELS[st.hider.coverKind] || "圆雪包");

    playing = true;
    elStartScreen.hidden = true;
    closeAllModals();
    elHud.hidden = false;
    elHudLevel.textContent = "亲子藏踪·藏";
    setHiderToolbarVisible(true);
    renderMissionTicket([]);
    showHint("请小侦探先闭眼！拖动雪地操控「" + st.hider.meta.name + "」踩出脚印，还可以留假岔路哦！", 5600);
  }

  function beginHideSeekWithPuzzle(puzzle, codeStr) {
    if (!world || !puzzle) return;
    activeHidePuzzle = puzzle;
    activeHideShareCode = codeStr || (Stories ? Stories.encodeHidePuzzle(puzzle) : "");
    setHiderToolbarVisible(false);
    setYardToolbarVisible(false);

    var arena = Levels.buildHideArena(puzzle.seed, puzzle.weather);
    activeLevelData = arena;
    world.toggleFarView(false);
    world.startHideSeek(arena, puzzle);
    updateZoomUI();

    playing = true;
    elStartScreen.hidden = true;
    closeAllModals();
    elHud.hidden = false;
    elHudLevel.textContent = "亲子藏踪·找";
    renderMissionTicket(world.getState().animals);
    showHint("🔍 寻踪开始！低头看木屋门前的动物脚印，分辨浅白假岔路，找到藏身点领它回暖屋吧！", 5800);
  }

  // ==================== Level Selector Modal ====================
  function openLevelsModal() {
    elLevelsContainer.innerHTML = "";
    var chapters = [
      { id: 5, title: "🏡 第五章 · 雪院新访客（新！白雪鸮、耳簇小猞猁与溪谷小水獭）" },
      { id: 4, title: "🎭 第四章 · 雪地剧场（新旧足迹、步距与侦探案件）" },
      { id: 1, title: "第一章 · 晴日初雪（认识六种动物脚印）" },
      { id: 2, title: "第二章 · 起风松林（交叉足迹与炊烟导航）" },
      { id: 3, title: "第三章 · 暮色归途（雪原路灯与风雪归家）" },
    ];

    chapters.forEach(function (ch) {
      var sec = document.createElement("div");
      sec.className = "chapter-group";
      var h3 = document.createElement("h3");
      h3.textContent = ch.title;
      sec.appendChild(h3);

      var grid = document.createElement("div");
      grid.className = "chapter-grid";

      Levels.ALL.filter(function (l) {
        return l.chapter === ch.id;
      }).forEach(function (l) {
        var isDone = save.completed.indexOf(l.id) !== -1;
        var isCur = l.id === activeLevelNum && (!world || world.getState().mode === "mission");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-btn" + (isCur ? " current" : "") + (isDone ? " completed" : "");
        btn.innerHTML =
          "<span>" + l.id + ". " + l.title + "</span>" +
          '<span class="lvl-check">' + (isDone ? "✓" : "›") + "</span>";
        btn.addEventListener("click", function () {
          if (Sound) {
            Sound.unlock();
            Sound.click();
          }
          startLevel(l.id, true);
        });
        grid.appendChild(btn);
      });

      sec.appendChild(grid);
      elLevelsContainer.appendChild(sec);
    });

    elLevelsModal.hidden = false;
  }

  // ==================== 360° 3D Field Guide Modal ====================
  function renderGuideTabs() {
    elGuideTabs.innerHTML = "";
    Catalog.LIST.forEach(function (sp) {
      var met = save.metSpecies.indexOf(sp.id) !== -1;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "guide-tab";
      btn.setAttribute("aria-selected", sp.id === selectedGuideSpecies ? "true" : "false");
      btn.innerHTML =
        '<span class="tab-svg">' + sp.svgTrack + "</span>" +
        "<span>" + sp.name + (met ? " ✓" : "") + "</span>";
      btn.addEventListener("click", function () {
        if (Sound) Sound.click();
        selectGuideSpecies(sp.id);
      });
      elGuideTabs.appendChild(btn);
    });
  }

  function selectGuideSpecies(spId) {
    selectedGuideSpecies = spId;
    var sp = Catalog.byId(spId);
    renderGuideTabs();
    elGuidePinyin.textContent = sp.pinyin;
    elGuideName.textContent = sp.name;
    elGuideEn.textContent = sp.enName + (save.metSpecies.indexOf(sp.id) !== -1 ? " · 已接回暖屋 ✓" : " · 待在雪原寻踪");
    elGuideSvg.innerHTML = sp.svgTrack;
    elGuideTrackTitle.textContent = "足迹特征：" + sp.trackTitle;
    elGuideGait.textContent = sp.gaitTip + " 常藏在：" + sp.hideHint + "。";
    elGuideFact.textContent = sp.fact;

    if (guideViewer) {
      guideViewer.resetSpin();
      guideViewer.showSpecies(spId);
      guideViewer.resize();
    }
  }

  function openGuide(initialSpeciesId) {
    elGuideModal.hidden = false;
    selectGuideSpecies(initialSpeciesId || selectedGuideSpecies || "fawn");
    requestAnimationFrame(function () {
      if (guideViewer) guideViewer.resize();
    });
  }

  function isModalOpen() {
    return (
      !elStartScreen.hidden ||
      !elPauseModal.hidden ||
      !elWinModal.hidden ||
      !elLevelsModal.hidden ||
      !elGuideModal.hidden ||
      !elStoryModal.hidden ||
      !elHideModal.hidden ||
      !elHandoffModal.hidden
    );
  }

  // ==================== Pointer, Touch Pinch, Wheel & Keyboard Input ====================
  var activePointers = new Map();
  var primaryPointer = null;
  var pinchStartDist = 0;

  function updateDragToward(clientX, clientY) {
    if (!world) return;
    var hit = world.screenToGround(clientX, clientY);
    if (!hit) return;
    var st = world.getState();
    var dx = hit.x - st.ranger.x;
    var dz = hit.z - st.ranger.z;
    var d = Math.hypot(dx, dz);
    if (d < 0.25) {
      world.setMoveVector(0, 0, true);
    } else {
      var strength = Math.min(1, d / 1.4);
      world.setMoveVector((dx / d) * strength, (dz / d) * strength, true);
    }
  }

  elCanvas.addEventListener("pointerdown", function (e) {
    if (!playing || isModalOpen() || !world) return;
    if (Sound) Sound.unlock();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      elCanvas.setPointerCapture(e.pointerId);
    } catch (err) {}

    if (activePointers.size === 2) {
      var pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      world.setMoveVector(0, 0, false);
      primaryPointer = null;
      return;
    }

    if (activePointers.size === 1) {
      primaryPointer = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        time: performance.now(),
        moved: false,
      };
    }
  });

  elCanvas.addEventListener("pointermove", function (e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2 && pinchStartDist > 10 && world) {
      var pts = Array.from(activePointers.values());
      var curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (curDist - pinchStartDist > 36) {
        world.toggleFarView(false);
        updateZoomUI();
        pinchStartDist = curDist;
      } else if (pinchStartDist - curDist > 36) {
        world.toggleFarView(true);
        updateZoomUI();
        pinchStartDist = curDist;
      }
      return;
    }

    if (primaryPointer && primaryPointer.id === e.pointerId) {
      primaryPointer.lastX = e.clientX;
      primaryPointer.lastY = e.clientY;
      var dist = Math.hypot(e.clientX - primaryPointer.startX, e.clientY - primaryPointer.startY);
      if (dist > 10 || performance.now() - primaryPointer.time > 160) {
        primaryPointer.moved = true;
        updateDragToward(e.clientX, e.clientY);
      }
    }
  });

  function onPointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (primaryPointer && primaryPointer.id === e.pointerId) {
      var wasTap = !primaryPointer.moved && performance.now() - primaryPointer.time < 360;
      var tx = primaryPointer.lastX;
      var ty = primaryPointer.lastY;
      primaryPointer = null;
      if (world) {
        world.setMoveVector(0, 0, false);
        if (wasTap && playing && !isModalOpen()) {
          var hit = world.screenToGround(tx, ty);
          if (hit) world.handleTapAt(hit.x, hit.z);
        }
      }
    }
  }
  elCanvas.addEventListener("pointerup", onPointerEnd);
  elCanvas.addEventListener("pointercancel", onPointerEnd);

  elCanvas.addEventListener(
    "wheel",
    function (e) {
      if (!playing || isModalOpen() || !world) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) > 6) {
        world.toggleFarView(e.deltaY > 0);
        updateZoomUI();
      }
    },
    { passive: false }
  );

  // Keyboard Controls
  var keysDown = {};
  root.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    keysDown[e.code] = true;
    if (e.code === "Escape") {
      if (!elGuideModal.hidden) elGuideModal.hidden = true;
      else if (!elStoryModal.hidden) elStoryModal.hidden = true;
      else if (!elHideModal.hidden) elHideModal.hidden = true;
      else if (!elLevelsModal.hidden) elLevelsModal.hidden = true;
      else if (!elPauseModal.hidden) elPauseModal.hidden = true;
      else if (playing && elWinModal.hidden && elHandoffModal.hidden) openPause();
    } else if ((e.code === "KeyZ" || e.code === "Space") && playing && !isModalOpen() && world) {
      e.preventDefault();
      world.toggleFarView();
      updateZoomUI();
    } else if (e.code === "KeyG" && playing && elWinModal.hidden && elHandoffModal.hidden) {
      if (elGuideModal.hidden) openGuide();
      else elGuideModal.hidden = true;
    }
  });
  root.addEventListener("keyup", function (e) {
    keysDown[e.code] = false;
  });

  function getKeyboardVector() {
    if (!playing || isModalOpen()) return null;
    var kx = 0, kz = 0;
    if (keysDown.ArrowLeft || keysDown.KeyA) kx -= 1;
    if (keysDown.ArrowRight || keysDown.KeyD) kx += 1;
    if (keysDown.ArrowUp || keysDown.KeyW) kz -= 1;
    if (keysDown.ArrowDown || keysDown.KeyS) kz += 1;
    if (kx === 0 && kz === 0) return null;
    var l = Math.hypot(kx, kz);
    return { x: kx / l, z: kz / l };
  }

  // ==================== UI Button Wiring ====================
  function openPause() {
    if (!activeLevelData || !world) return;
    var st = world.getState();
    if (st.mode === "yard") {
      elPauseInfo.textContent =
        "暖屋雪院 · 家园营造与自由漫步（已建 " + save.builtStructures.length + "/4，柴火 " + save.woodStock + " 捆）";
    } else if (st.mode === "hide_setup") {
      elPauseInfo.textContent = "亲子雪原藏踪 · 出题人藏身回合";
    } else if (st.mode === "hide_seek") {
      elPauseInfo.textContent = "亲子雪原藏踪 · 小侦探寻踪回合";
    } else {
      elPauseInfo.textContent =
        activeLevelData.chapterName + " · 第 " + activeLevelData.id + " 关《" + activeLevelData.title + "》";
    }
    elPauseModal.hidden = false;
  }

  elBtnStart.addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    startLevel(save.currentLevel, true);
  });

  // Jump straight into Snow Story Theater & New Visitors (first unfinished 19..27 or 19)
  document.getElementById("btn-start-theater").addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    var targetLvl = 19;
    for (var id = 19; id <= Levels.COUNT; id++) {
      if (save.completed.indexOf(id) === -1) {
        targetLvl = id;
        break;
      }
    }
    startLevel(targetLvl, true);
  });

  // Open Parent-Child Hide & Seek Modal
  document.getElementById("btn-start-hide").addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    openHideModal();
  });
  document.getElementById("btn-pause-hide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openHideModal();
  });
  document.getElementById("btn-levels-hide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openHideModal();
  });
  document.getElementById("btn-close-hide").addEventListener("click", function () {
    if (Sound) Sound.click();
    elHideModal.hidden = true;
  });

  // Weather picker in Hide Modal
  elHideModal.querySelectorAll(".weather-opt").forEach(function (wb) {
    wb.addEventListener("click", function () {
      if (Sound) Sound.click();
      hideChoiceWeather = Number(wb.getAttribute("data-weather")) || 0;
      renderHideModalOptions();
    });
  });

  document.getElementById("btn-begin-hiding").addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    beginHideSetup();
  });

  document.getElementById("btn-play-code").addEventListener("click", function () {
    if (!Stories) return;
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    var raw = elHideCodeInput.value;
    var parsed = Stories.decodeHidePuzzle(raw);
    if (!parsed) {
      showHint("藏踪码格式不对哦，请粘贴以 SNOW- 开头的完整藏踪分享码！", 4000);
      return;
    }
    beginHideSeekWithPuzzle(parsed, raw.trim());
  });

  // Hider Bottom Toolbar Buttons
  elBtnHiderSprint.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.click();
    var on = world.setHiderSprint();
    elBtnHiderSprint.setAttribute("aria-pressed", on ? "true" : "false");
    elBtnHiderSprint.textContent = on ? "🏃 大步快跑：开" : "🏃 大步快跑：关";
    showHint(on ? "开启大步奔跑！脚印间距变宽啦，小侦探能看出你在这里加速哦！" : "恢复悠闲慢走步距。", 3200);
  });

  elBtnHiderDecoy.addEventListener("click", function () {
    if (!world) return;
    var res = world.spawnHiderDecoy();
    if (!res.ok) {
      if (Sound) Sound.click();
      if (res.reason) showHint(res.reason, 3400);
      return;
    }
    elBtnHiderDecoy.textContent = "🐾 留假岔路 (" + res.count + "/3)";
    showHint(
      res.kind === 0
        ? "已朝旁边踩出一段浅白色的假旧脚印 + 空雪包迷惑小侦探！"
        : "已朝旁边留下一串滚落松果痕迷惑小侦探！",
      3800
    );
  });

  elBtnHiderCover.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.click();
    var nextCover = world.cycleHiderCover();
    elBtnHiderCover.textContent = "⛺ 藏进：" + (COVER_LABELS[nextCover] || "圆雪包");
  });

  elBtnHiderDone.addEventListener("click", function () {
    if (!world || !Stories) return;
    var res = world.finishHiding();
    if (!res.ok) {
      if (Sound) Sound.click();
      showHint(res.reason, 4000);
      return;
    }
    if (Sound && Sound.theater) Sound.theater();
    activeHidePuzzle = res.puzzle;
    activeHideShareCode = Stories.encodeHidePuzzle(res.puzzle);
    // Immediately rebuild scene at cabin front door so nothing peeks behind handoff card!
    var arena = Levels.buildHideArena(res.puzzle.seed, res.puzzle.weather);
    activeLevelData = arena;
    world.toggleFarView(false);
    world.startHideSeek(arena, res.puzzle);
    updateZoomUI();
    setHiderToolbarVisible(false);

    elHandoffCodeOut.value = activeHideShareCode;
    elHandoffModal.hidden = false;
  });

  document.getElementById("btn-copy-handoff").addEventListener("click", function () {
    if (Sound) Sound.click();
    copyShareCode(elHandoffCodeOut, document.getElementById("btn-copy-handoff"));
  });

  document.getElementById("btn-win-copy").addEventListener("click", function () {
    if (Sound) Sound.click();
    copyShareCode(elWinShareInput, document.getElementById("btn-win-copy"));
  });

  document.getElementById("btn-start-seeking").addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    elHandoffModal.hidden = true;
    elHudLevel.textContent = "亲子藏踪·找";
    if (world) renderMissionTicket(world.getState().animals);
    showHint("🔍 小侦探出发！先看门前的立体脚印对照图鉴猜是谁，小心浅白假岔路哦！", 5600);
  });

  // Story Theater Modal Buttons
  document.getElementById("btn-close-story").addEventListener("click", function () {
    if (Sound) Sound.click();
    elStoryModal.hidden = true;
  });
  document.getElementById("btn-story-continue").addEventListener("click", function () {
    if (Sound) Sound.click();
    elStoryModal.hidden = true;
  });
  document.getElementById("btn-win-story").addEventListener("click", function () {
    if (Sound) Sound.click();
    theaterFrameIdx = 0;
    openStoryModal();
  });
  document.getElementById("btn-theater-prev").addEventListener("click", function () {
    if (!activeLevelData || !Stories) return;
    if (Sound) Sound.click();
    theaterFrameIdx = Math.max(0, theaterFrameIdx - 1);
    renderTheaterFrame(Stories.byLevel(activeLevelData.id));
  });
  document.getElementById("btn-theater-next").addEventListener("click", function () {
    if (!activeLevelData || !Stories) return;
    if (Sound) Sound.click();
    var stStory = Stories.byLevel(activeLevelData.id);
    if (!stStory) return;
    theaterFrameIdx = Math.min(stStory.frames.length - 1, theaterFrameIdx + 1);
    renderTheaterFrame(stStory);
  });
  document.getElementById("btn-theater-speak").addEventListener("click", function () {
    if (!activeLevelData || !Stories || !Sound) return;
    var stStory = Stories.byLevel(activeLevelData.id);
    if (!stStory || !stStory.frames[theaterFrameIdx]) return;
    var fr = stStory.frames[theaterFrameIdx];
    Sound.unlock();
    Sound.speak(fr.step + "。" + fr.caption);
  });

  // Standard Navigation Buttons
  document.getElementById("btn-open-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    openLevelsModal();
  });
  document.getElementById("btn-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    openLevelsModal();
  });
  document.getElementById("btn-pause-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    elPauseModal.hidden = true;
    openLevelsModal();
  });
  document.getElementById("btn-close-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    elLevelsModal.hidden = true;
  });

  function enterYard() {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    startLevel(0, true);
  }
  document.getElementById("btn-yard").addEventListener("click", enterYard);
  document.getElementById("btn-pause-yard").addEventListener("click", enterYard);
  document.getElementById("btn-levels-yard").addEventListener("click", enterYard);

  document.getElementById("btn-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide();
  });
  document.getElementById("btn-start-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide();
  });
  document.getElementById("btn-win-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide(selectedGuideSpecies);
  });
  document.getElementById("btn-close-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    elGuideModal.hidden = true;
  });
  document.getElementById("btn-guide-speak").addEventListener("click", function () {
    var sp = Catalog.byId(selectedGuideSpecies);
    if (Sound) {
      Sound.unlock();
      Sound.animal(sp.soundType);
      Sound.speak(sp.name + "。" + sp.trackTitle + "。" + sp.fact);
    }
  });

  elBtnZoom.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.click();
    world.toggleFarView();
    updateZoomUI();
  });

  elBtnMute.addEventListener("click", function () {
    if (!Sound) return;
    Sound.toggleMute();
    updateMuteUI();
  });

  document.getElementById("btn-pause").addEventListener("click", function () {
    if (Sound) Sound.click();
    openPause();
  });
  document.getElementById("btn-resume").addEventListener("click", function () {
    if (Sound) Sound.click();
    elPauseModal.hidden = true;
  });
  document.getElementById("btn-restart").addEventListener("click", function () {
    if (Sound) Sound.click();
    var mode = world ? world.getState().mode : "mission";
    if (mode === "hide_seek" && activeHidePuzzle) {
      beginHideSeekWithPuzzle(activeHidePuzzle, activeHideShareCode);
    } else if (mode === "hide_setup") {
      beginHideSetup();
    } else {
      startLevel(activeLevelNum, true);
    }
  });

  elBtnNextLevel.addEventListener("click", function () {
    if (Sound) Sound.click();
    var mode = world ? world.getState().mode : "mission";
    if (mode === "hide_seek") {
      openHideModal();
      return;
    }
    if (activeLevelNum >= Levels.COUNT) {
      startLevel(0, true);
    } else {
      startLevel(activeLevelNum + 1, true);
    }
  });

  root.addEventListener("resize", function () {
    if (world) world.resize();
    if (guideViewer && !elGuideModal.hidden) guideViewer.resize();
  });

  // ==================== Boot 3D Assets & Main Loop ====================
  updateMuteUI();
  updateGuideCountUI();

  World3D.loadAssets()
    .then(function (assets) {
      world = World3D.createWorld(elCanvas, assets, {
        onRescue: onRescueAnimal,
        onClueFound: onClueFound,
        onLevelComplete: onLevelComplete,
        onYardWoodPickup: function () {
          save.woodStock = (save.woodStock || 0) + 1;
          writeSave(save);
          renderYardToolbar();
          showHint("🪵 捡到一捆雪松干柴！（当前柴火 " + save.woodStock + " 捆，可在下方营造雪院新建筑）", 3800);
        },
        onTapYardPlot: function (bDef) {
          tryBuildYardStructure(bDef);
        },
        onToggleSolstice: function () {
          toggleYardSolstice();
        },
        onHint: function (msg) {
          showHint(msg, 4200);
        },
      });
      guideViewer = World3D.createGuideViewer(elGuideCanvas, assets);

      startLevel(save.currentLevel, false);
      elBtnStart.disabled = false;
      elBtnStartText.textContent =
        save.completed.length > 0 ? "继续踏雪（第 " + save.currentLevel + " 关）›" : "踏雪出发 ›";

      var lastTime = performance.now();
      function frame(now) {
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // If holding pointer down continuously without moving mouse, keep walking toward pointer!
        if (primaryPointer && primaryPointer.moved && playing && !isModalOpen()) {
          updateDragToward(primaryPointer.lastX, primaryPointer.lastY);
        }

        if (!elGuideModal.hidden && guideViewer) {
          guideViewer.renderStep(dt);
          return;
        }

        if (elPauseModal.hidden && elStoryModal.hidden && elHideModal.hidden && elHandoffModal.hidden) {
          world.update(dt, getKeyboardVector());
        }
        world.render();
      }
      requestAnimationFrame(frame);
      if(window.ClayLoad) window.ClayLoad.ready();
    })
    .catch(function (err) {
      if(window.ClayLoad) window.ClayLoad.fail();
      console.error("Failed to load 3D snow-tracks assets:", err);
      elBtnStartText.textContent = "加载失败，请刷新重试";
    });
})(window);
