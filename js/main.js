(function () {
  'use strict';

  var STATES = ['hero', 'menu', 'projects', 'detail'];

  function stateFromHash() {
    var h = window.location.hash.replace('#', '').trim();
    return STATES.indexOf(h) !== -1 ? h : 'hero';
  }

  function syncLogoBackTarget(state) {
    if (!logo) return;
    var target = state === 'detail' ? 'projects' :
      state === 'projects' ? 'menu' : 'hero';
    logo.href = '#' + target;
    logo.dataset.goto = target;
  }

  var logo = document.querySelector('.logo');
  var heroTitle = document.querySelector('.hero__title');
  var heroText = document.querySelector('.hero__text');
  var menu = document.querySelector('.menu');
  var menuReturnZone = document.querySelector('.menu-return-zone');
  var menuLinks = menu ? menu.querySelectorAll('a') : [];
  var projectsLink = menu ? menu.querySelector('a[href="#projects"]') : null;
  var projectsList = document.querySelector('.projects--list');
  var detailImage = document.querySelector('.detail-img');
  var hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var pointerX = null;
  var pointerY = null;
  var returnZoneArmed = true;
  var projectClickTimer = null;
  var projectExitTimer = null;
  var projectEntryTransitionTarget = null;
  var projectEntryTransitionHandler = null;
  var pendingDetailImage = null;
  var detailTransitionImage = null;
  var isAnimating = false;

  function resetMenuSelection() {
    if (menu) {
      menu.classList.remove('is-focused');
    }
    for (var i = 0; i < menuLinks.length; i++) {
      menuLinks[i].classList.remove('is-active');
    }
  }

  function cancelProjectReturn() {
    if (projectExitTimer !== null) {
      window.clearTimeout(projectExitTimer);
      projectExitTimer = null;
    }
    if (projectsList) projectsList.classList.remove('is-exiting');
  }

  function cancelProjectEntryExpansion() {
    if (projectEntryTransitionTarget && projectEntryTransitionHandler) {
      projectEntryTransitionTarget.removeEventListener(
        'transitionend',
        projectEntryTransitionHandler
      );
    }
    projectEntryTransitionTarget = null;
    projectEntryTransitionHandler = null;
  }

  function cancelDetailImageTransition() {
    if (detailTransitionImage && detailTransitionImage.parentNode) {
      detailTransitionImage.parentNode.removeChild(detailTransitionImage);
    }
    detailTransitionImage = null;
    if (detailImage) detailImage.classList.remove('is-transitioning');
  }

  function startDetailImageTransition(source) {
    cancelDetailImageTransition();
    if (!source || !detailImage ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var target = detailImage.getBoundingClientRect();
    if (!target.width || !target.height || !source.width || !source.height) return;

    var image = document.createElement('img');
    image.className = 'detail-transition-image';
    image.src = source.src;
    image.alt = '';
    image.style.left = source.left + 'px';
    image.style.top = source.top + 'px';
    image.style.width = source.width + 'px';
    image.style.height = source.height + 'px';
    image.style.opacity = source.opacity;
    document.body.appendChild(image);
    detailTransitionImage = image;
    detailImage.classList.add('is-transitioning');
    void image.offsetWidth;

    image.addEventListener('transitionend', function onTransitionEnd(e) {
      if (e.target !== image || e.propertyName !== 'transform') return;
      image.removeEventListener('transitionend', onTransitionEnd);
      cancelDetailImageTransition();
    });

    var scaleX = target.width / source.width;
    var scaleY = target.height / source.height;
    var shiftX = target.left - source.left;
    var shiftY = target.top - source.top;
    window.requestAnimationFrame(function () {
      image.style.transform =
        'translate(' + shiftX + 'px, ' + shiftY + 'px) scale(' + scaleX + ', ' + scaleY + ')';
      image.style.opacity = '1';
    });
  }

  function startProjectReturn() {
    if (!projectsList || projectExitTimer !== null) return;

    cancelProjectEntryExpansion();
    returnZoneArmed = false;
    projectsList.classList.remove('is-hover-open');
    projectsList.classList.add('is-exiting');
    projectExitTimer = window.setTimeout(function () {
      projectExitTimer = null;
      if (document.body.dataset.state !== 'projects' ||
          window.location.hash !== '#projects') return;

      var rect = menuReturnZone.getBoundingClientRect();
      if (pointerX >= rect.left && pointerX < rect.right &&
          pointerY >= rect.top && pointerY < rect.bottom) {
        window.location.hash = '#menu';
      } else {
        projectsList.classList.remove('is-exiting');
        returnZoneArmed = true;
      }
    }, 1100);
  }

  function handlePointerMove(e) {
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (document.body.dataset.state === 'projects' && menuReturnZone) {
      var returnRect = menuReturnZone.getBoundingClientRect();
      var inReturnZone = pointerX >= returnRect.left && pointerX < returnRect.right &&
        pointerY >= returnRect.top && pointerY < returnRect.bottom;

      if (inReturnZone) {
        if (returnZoneArmed) startProjectReturn();
      } else {
        returnZoneArmed = true;
        cancelProjectReturn();
      }
    }
  }

  function addParallax(elements) {
    for (var i = 0; i < elements.length; i++) {
      (function (element) {
        element.addEventListener('pointermove', function (e) {
          var rect = element.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width - 0.5;
          var y = (e.clientY - rect.top) / rect.height - 0.5;
          element.style.setProperty('--pointer-shift-x', (x * 3) + 'px');
          element.style.setProperty('--pointer-shift-y', (y * 2) + 'px');
        });

        element.addEventListener('pointerleave', function () {
          element.style.setProperty('--pointer-shift-x', '0px');
          element.style.setProperty('--pointer-shift-y', '0px');
        });
      })(elements[i]);
    }
  }

  function startMenuEntrance() {
    if (!menu) return;
    menu.classList.remove('is-entering', 'is-entered');
    void menu.offsetWidth;
    menu.classList.add('is-entering');
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        menu.classList.add('is-entered');
      });
    });
  }

  function finishHeroToMenu() {
  startMenuEntrance();
  document.body.dataset.state = 'menu';
  syncLogoBackTarget('menu');
  document.body.classList.remove('is-exiting');
  if (logo) logo.classList.remove('is-exiting');
  if (heroTitle) heroTitle.classList.remove('is-exiting');
  if (heroText) heroText.classList.remove('is-exiting');
  window.scrollTo(0, 0);
  isAnimating = false;
}

  function apply() {
    var next = stateFromHash();
    var current = document.body.dataset.state;

    if (isAnimating) return;
    if (next !== 'projects') {
      cancelProjectReturn();
      cancelProjectEntryExpansion();
    }
    if (next !== 'detail') cancelDetailImageTransition();
    if (next !== 'projects' && projectsList) {
      projectsList.classList.remove('is-hover-open');
    }
    if (next === 'menu') resetMenuSelection();

    // переход с первого экрана на меню: анимация логотипа + кроссфэйд текста
    if (current === 'hero' && next === 'menu') {
      isAnimating = true;
      document.body.classList.add('is-exiting');
      if (logo) logo.classList.add('is-exiting');
      if (heroTitle) heroTitle.classList.add('is-exiting');
      if (heroText) heroText.classList.add('is-exiting');
      if (menu) menu.classList.remove('is-entering');

      // после завершения анимации ухода переключаем состояние и показываем меню
      setTimeout(finishHeroToMenu, 600);
      return;
    }

    if (next === 'menu' && current !== 'hero' && menu) startMenuEntrance();
    document.body.dataset.state = next;
    syncLogoBackTarget(next);
    if (next === 'detail') {
      startDetailImageTransition(pendingDetailImage);
      pendingDetailImage = null;
    }
    if (next === 'projects' && menuReturnZone && hasFinePointer) {
      if (projectClickTimer !== null) {
        window.clearTimeout(projectClickTimer);
        projectClickTimer = null;
      }
      var zoneRect = menuReturnZone.getBoundingClientRect();
      returnZoneArmed = pointerX === null || pointerY === null ||
        pointerX < zoneRect.left || pointerX >= zoneRect.right ||
        pointerY < zoneRect.top || pointerY >= zoneRect.bottom;
    }
    if (next === 'projects' && projectsList) {
      if (projectExitTimer !== null) {
        window.clearTimeout(projectExitTimer);
        projectExitTimer = null;
      }
      projectsList.classList.remove('is-exiting');
      projectsList.classList.remove('is-entering');
      projectsList.classList.remove('is-hover-open');
      projectsList.classList.add('is-preparing');
      var projectItems = projectsList.querySelectorAll('.proj');
      for (var itemIndex = 0; itemIndex < projectItems.length; itemIndex++) {
        projectItems[itemIndex].style.setProperty('--project-start-x', '0px');
        projectItems[itemIndex].style.setProperty('--project-start-y', '0px');
      }
      void projectsList.offsetWidth;

      var projectCount = document.querySelector('.head__count');
      if (projectCount) {
        var countRect = projectCount.getBoundingClientRect();
        var startX = countRect.left + countRect.width / 2;
        var startY = countRect.top + countRect.height / 2;
        for (var i = 0; i < projectItems.length; i++) {
          var itemRect = projectItems[i].getBoundingClientRect();
          projectItems[i].style.setProperty('--project-start-x', (startX - itemRect.left) + 'px');
          projectItems[i].style.setProperty('--project-start-y', (startY - itemRect.top) + 'px');
        }
      }

      void projectsList.offsetWidth;
      projectsList.classList.remove('is-preparing');
      void projectsList.offsetWidth;
      var activeProject = projectsList.querySelector('.proj--active');
      if (activeProject) {
        projectEntryTransitionTarget = activeProject;
        projectEntryTransitionHandler = function (e) {
          if (e.target !== activeProject || e.propertyName !== 'transform') return;
          cancelProjectEntryExpansion();
          if (document.body.dataset.state === 'projects' &&
              window.location.hash === '#projects') {
            projectsList.classList.add('is-hover-open');
          }
        };
        activeProject.addEventListener('transitionend', projectEntryTransitionHandler);
      }
      projectsList.classList.add('is-entering');
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', apply);
  apply();

  if (hasFinePointer) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
  }

  if (projectsList) {
    projectsList.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var project = e.target.closest('.proj');
      if (!project) return;

      var preview = project.querySelector('.proj__preview');
      var previewImage = preview ? preview.querySelector('img') : null;
      if (!previewImage || getComputedStyle(preview).visibility !== 'visible' ||
          parseFloat(getComputedStyle(preview).opacity) <= 0) {
        pendingDetailImage = null;
        return;
      }

      var rect = preview.getBoundingClientRect();
      var projectOpacity = parseFloat(getComputedStyle(project).opacity);
      pendingDetailImage = {
        src: previewImage.currentSrc || previewImage.src,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        opacity: String(parseFloat(getComputedStyle(preview).opacity) * projectOpacity)
      };
    });
  }

  if (projectsLink) {
    projectsLink.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (document.body.dataset.state !== 'menu') return;

      if (projectClickTimer !== null) window.clearTimeout(projectClickTimer);
      resetMenuSelection();
      menu.classList.add('is-focused');
      projectsLink.classList.add('is-active');
      projectClickTimer = window.setTimeout(function () {
        projectClickTimer = null;
        window.location.hash = '#projects';
      }, 360);
    });
  }

  if (hasFinePointer && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addParallax(menuLinks);
    if (projectsList) addParallax(projectsList.querySelectorAll('.proj'));
  }

  /* кастомный курсор из макета: точка + подпись */
  var cursor = document.querySelector('.cursor');
  if (cursor && hasFinePointer) {
    document.documentElement.classList.add('has-custom-cursor');

    var x = window.innerWidth / 2;
    var y = window.innerHeight / 2;

    var move = function (e) {
      x = e.clientX;
      y = e.clientY;
      cursor.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-5.5px)';
    };

    cursor.style.transform =
      'translate(' + x + 'px,' + y + 'px) translate(-50%,-5.5px)';

    window.addEventListener('pointermove', move, { passive: true });
  }

  /* на первом экране клик по фону открывает меню */
  var stage = document.querySelector('.stage');
  stage.addEventListener('click', function (e) {
    if (document.body.dataset.state !== 'hero') return;
    if (e.target.closest('a')) return;
    window.location.hash = '#menu';
  });
})();
