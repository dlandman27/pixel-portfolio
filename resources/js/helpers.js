$(function () {
  if (window.RIVER_MODE) {
    // The river world replaces map.html below the top river (river-world.js)
    var map = document.getElementById('map');
    if (window.NorthEntrance) NorthEntrance.mount(map);
    if (window.RiverWorld) RiverWorld.mount(map);
  } else {
    $('#map').load('resources/components/map.html?v=nopaws-1', function () {
      if (window.NorthEntrance) NorthEntrance.mount(this);
    });
  }

  $('#fishbook').load('resources/modals/fishbook.modal.html', function () {});

  $('#achievement').load('resources/modals/achievement.toast.html', function () {});

  $('#painting-lightbox').load('resources/modals/painting.lightbox.html', function () {});
  
  // Load project lightbox modal
  $('body').append('<div id="project-lightbox"></div>');
  $('#project-lightbox').load('resources/modals/portfolio-project.lightbox.html', function () {});
});
