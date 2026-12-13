// Small enhancements for anastasia.stowers.info: scroll fade-ins and the theme toggle

// Fade sections up as they scroll into view
(function () {
  // The 'js' class (which hides .reveal until it scrolls in) is set by the script in <head>
  if (!('IntersectionObserver' in window)) return
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in')
        observer.unobserve(entry.target)
      }
    })
  }, { threshold: 0.15 })
  document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el) })
})()

// Light/dark toggle: remembers the choice; otherwise keeps following the system
;(function () {
  var root = document.documentElement
  var button = document.querySelector('.theme-toggle')
  if (!button) return
  var media = matchMedia('(prefers-color-scheme: dark)')
  var chameleon = document.querySelector('.avatar-status-emoji')
  var clicks = []
  var transition = null

  var toolbar = document.querySelectorAll('meta[name="theme-color"]')
  function apply (theme) {
    root.setAttribute('data-theme', theme)
    // Match the mobile browser toolbar to the chosen theme's hero color
    for (var i = 0; i < toolbar.length; i++) toolbar[i].setAttribute('content', theme === 'dark' ? '#3A2426' : '#FFD6D2')
    button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
  }
  function saved () { try { return localStorage.getItem('theme') } catch (e) { return null } }

  // Restart a one-off CSS animation class on the chameleon
  function flash (className) {
    if (!chameleon) return
    chameleon.classList.remove(className)
    void chameleon.offsetWidth
    chameleon.classList.add(className)
  }
  if (chameleon) chameleon.addEventListener('animationend', function () { chameleon.classList.remove('cycle') })

  // Easter egg: click the toggle five times in quick succession
  function disco () {
    if (!chameleon || chameleon.classList.contains('disco')) return
    chameleon.classList.remove('cycle')
    chameleon.classList.add('disco')
    say("Okay, okay, I'll blend in with anything.")
    setTimeout(function () { chameleon.classList.remove('disco') }, 4000)
  }
  // The chameleon says something in a speech bubble next to its badge
  function say (message) {
    var wrap = document.querySelector('.avatar-wrap')
    if (!wrap) return
    // Screen readers: announce through the live region that's already in the page
    var live = document.getElementById('chameleon-says')
    if (live) {
      live.textContent = ''
      setTimeout(function () { live.textContent = message }, 50)
    }
    var el = document.createElement('div')
    el.className = 'speech'
    el.setAttribute('aria-hidden', 'true')
    el.textContent = message
    wrap.appendChild(el)
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('show') }) })
    setTimeout(function () {
      el.classList.remove('show')
      setTimeout(function () { el.remove() }, 400)
      if (live) live.textContent = ''
    }, 3800)
  }


  var current = root.getAttribute('data-theme')
  apply(current)

  function overButton (e) {
    var r = button.getBoundingClientRect()
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
  }
  // Rapid clicks shouldn't double/triple-click-select the name next to the button
  button.addEventListener('mousedown', function (e) { if (e.detail > 1) e.preventDefault() })
  // While a reveal is running, the browser sends every click to the page root rather than the
  // element under the pointer. Catch those so fast clicks on the toggle still count (and select nothing).
  root.addEventListener('mousedown', function (e) { if (transition && e.target === root) e.preventDefault() })
  root.addEventListener('click', function (e) { if (transition && e.target === root && overButton(e)) toggle() })

  button.addEventListener('click', toggle)
  function toggle () {
    // A streak of clicks, each within 1.5s of the last
    var now = Date.now()
    clicks = (clicks.length && now - clicks[clicks.length - 1] < 1500) ? clicks.concat(now) : [now]
    if (clicks.length >= 5) { clicks = []; disco() }

    current = current === 'dark' ? 'light' : 'dark'
    // Always apply the latest choice, even if an earlier reveal finishes late
    function change () {
      try { localStorage.setItem('theme', current) } catch (e) {}
      apply(current)
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change()
      flash('cycle')
      return
    }

    // Reveal the new theme in a circle that grows out of the toggle button
    var r = button.getBoundingClientRect()
    var x = r.left + r.width / 2
    var y = r.top + r.height / 2
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    var duration = 600
    if (transition) { change(); flash('cycle'); return } // clicked mid-reveal: just switch
    var t = transition = document.startViewTransition(change)
    t.finished.finally(function () { if (transition === t) transition = null })
    t.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: duration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      )
      // The chameleon scrambles to match as the new colors wash over it
      if (chameleon) {
        var c = chameleon.getBoundingClientRect()
        var reach = Math.hypot(c.left + c.width / 2 - x, c.top + c.height / 2 - y) / radius
        setTimeout(function () { flash('cycle') }, duration * Math.min(1, reach) * 0.8)
      }
    }).catch(function () {}) // a skipped reveal is expected, not an error
  }

  function onSystemChange (e) {
    if (!saved()) apply(current = e.matches ? 'dark' : 'light')
  }
  // Safari before 14 only has the older addListener
  if (media.addEventListener) media.addEventListener('change', onSystemChange)
  else if (media.addListener) media.addListener(onSystemChange)
})()
