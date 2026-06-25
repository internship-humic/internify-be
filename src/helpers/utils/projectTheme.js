const PROJECT_ICON_BACKGROUND_COLORS = {
  code: '#BA1A1A', //red
  chart: '#0088FF', //blue
  cloud: '#6155F5', //indigo
  mobile: '#008000', //green
  gear: '#800080', //purple
  users: '#FFC0CB', //pink
  clipboard: '#000000', //black
  speedometer: '#AC7F5E', //brown
  lightbulb: '#FF8D28', //orange
  shield: '#00C0E8', //cyan
};

function getProjectBackgroundColor(projectIcon) {
  return PROJECT_ICON_BACKGROUND_COLORS[projectIcon] || '#EEF2FF';
}

module.exports = {
  PROJECT_ICON_BACKGROUND_COLORS,
  getProjectBackgroundColor,
};
