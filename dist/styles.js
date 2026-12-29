export function cssData(user) {
  var css =`
  
  ha-card {
    overflow: hidden;
    --rail_border_color: transparent;
    --auto_color: rgb(227, 99, 4, 1);
    --cool_color: rgba(0, 122, 241, 0.6);
    --cool_colorc: rgba(0, 122, 241, 1);
    --heat_color: #ff8100;
    --heat_colorc: rgb(227, 99, 4, 1);
    --manual_color: #44739e;
    --off_color: #8a8a8a;
    --fan_only_color: #D7DBDD;
    --dry_color: #efbd07;
    --idle_color: #808080;
    --unknown_color: #bac;
    --text-color: white;
  }
  ha-card.no_card{
    background-color: transparent;
    border: none;
    box-shadow: none;
  }
  ha-card.no_card .prop{
    display: none;
  }
  .auto, .heat_cool {
    --mode_color: var(--auto_color);
  }
  
  .cool {
    --mode_color: var(--cool_color);
  }
  
  .heat {
    --mode_color: var(--heat_color);
  }
  
  .manual {
    --mode_color: var(--manual_color);
  }
  
  .off {
    --mode_color: var(--off_color);
  }
  .more {
    --mode_color: var(--off_color);
  }
  .fan_only {
    --mode_color: var(--fan_only_color);
  }
  
  .eco {
    --mode_color: var(--auto_color);
  }
  
  .dry {
    --mode_color: var(--dry_color);
  }
  
  .idle {
    --mode_color: var(--idle_color);
  }
  
  .unknown-mode {
    --mode_color: var(--unknown_color);
  }
  .c_body {
    padding: 5% 5% 5% 5%;
  }
  .c_icon{
    position: absolute;
    cursor: pointer;
    top: 0;
    right: 0;
    z-index: 25;
  }
  .climate_info {
    position: absolute;
    top: 82%;
    left: 50%;
    transform: translate(-50%, -50%);
    /* size relative to the dial (clamped like .dial), kept square */
    width: calc(clamp(150px, 90%, 300px) * 0.2);
    height: auto;
    aspect-ratio: 1 / 1;
    --background-color: white;
  }
  .modes, .mode_color{
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100%;
    height: 100%;
    transform: translate(-50%, -50%);
  }
  /* mode button: icon centred with padding inside the circle */
  .climate_info .modes {
    box-sizing: border-box;
    padding: 16%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .modes ha-icon {
    color: var(--mode_color);
    --mdc-icon-size: 100%;
  }
  .dialog{
    background-color:#0000008c;
    box-sizing: border-box;
    /* match the dial exactly: same width clamp, always square */
    width: 90%;
    height: auto;
    max-width: 300px;
    min-width: 150px;
    max-height: none;
    aspect-ratio: 1 / 1;
    /* without these, 3 rows of icons force the box taller than wide */
    min-height: 0;
    overflow: hidden;
    margin: 0;
    border-radius: 50%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    align-content: center;
    top: 50%;
    left: 50%;
    backdrop-filter: blur(6px) grayscale(50%);
    box-shadow: 0px 0px 10px 0px #696969;
    border: 1px solid #ffffff;
  }
  /* each mode is a square cell, icon centred in it; rows are centred by the dialog's flex */
  .dialog span {
    width: 30%;
    aspect-ratio: 1 / 1;
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dialog ha-icon {
    color: var(--mode_color);
    /* absolute size: a % here is applied twice inside ha-icon, shrinking and offsetting the glyph.
       --dialog-size is set from the measured dial in _positionDialog */
    --mdc-icon-size: calc(var(--dialog-size, 300px) * 0.18);
    margin: 0;
  }
  .dialog.hide{
    display: none;
  }
  .dialog.pending{
    border: 1px solid var(--mode_color);
    box-shadow: 0px 0px 10px 0px var(--mode_color);
    animation: dialog-pending .8s infinite alternate;
  }
  
  @keyframes dialog-pending
  {
      from {box-shadow: 0px 0px 10px 0px var(--mode_color);}
      to {box-shadow: 0px 0px 0px 0px var(--mode_color);}
  }
  
  .dot_r{
    height: 100%;
    width: 100%;
    background-color: white;
    border-radius: 50%;
    display: inline-block;
    opacity: 0.1;
  }
  .dot_h{
    visibility: hidden;
  }
  
  
  
  .dial {
    user-select: none;
    max-width: 300px;
    min-width: 150px;
    display: block;
    margin: 0 auto;
    --thermostat-off-fill: transparent;
    --thermostat-path-color: rgba(255, 255, 255, 0.3);
    --thermostat-path-active-color: rgba(255, 255, 255, 0.8);
    --thermostat-path-active-color-large: rgba(255, 255, 255, 1);
    --thermostat-text-color: white;
  }
  
  .dial.has-thermo .dial__ico__leaf {
    visibility: hidden;
  }
  .dial .dial__shape {
    transition: fill 0.5s;
    fill: var(--thermostat-off-fill);
  }
  
  .dial__ico__thermo {
    fill: var(--thermostat-path-active-color);
    opacity: 0;
    transition: opacity 0.5s;
    pointer-events: none;
  }
  .dial.has-thermo .dial__ico__thermo {
    display: block;
    opacity: 1;
    pointer-events: initial;
  }
  .dial__editableIndicator {
    fill: white;
    fill-rule: evenodd;
    opacity: 0;
    transition: opacity 0.5s;
  }
  .dial--edit .dial__editableIndicator {
    opacity: 1;
  }
  .dial--state--off .dial__shape {
    fill: var(--thermostat-off-fill);
  }
  .dial--state--heat .dial__shape {
    fill: var(--heat_colorc);
  }
  .dial--state--cool .dial__shape {
    fill: var(--cool_colorc);
  }
  .dial--state--auto .dial__shape {
    fill: var(--auto_color);
  }
  .dial--state--fan_only .dial__shape {
    fill: var(--fan_only_color);
  }
  .dial--state--dry .dial__shape {
    fill: var(--dry_color);
  }
  .dial--state--idle .dial__shape {
    fill: var(--idle_color);
  }
  .dial__ticks path {
    fill: var(--thermostat-path-color);
  }
  .dial__ticks path.active {
    fill: var(--mode_color);
  }
  .dial__ticks path.large {
    fill: white;
  }
  /* current temperature: faded so it reads differently from the setpoint */
  .dial__ticks path.large.ambient {
    opacity: 0.5;
  }
  .dial text, .dial text tspan {
    fill: var(--thermostat-text-color);
    text-anchor: middle;
    font-family: Helvetica, sans-serif;
    alignment-baseline: central;
    dominant-baseline: central;
  }
  .dial__lbl--target {
    font-size: 120px;
    font-weight: bold;
    visibility: hidden;
  }
  .dial__lbl--low, .dial__lbl--high {
    font-size: 90px;
    font-weight: bold;
    visibility: hidden;
  }
  .dial.in_control .dial__lbl--target {
    visibility: visible;
  }
  .dial.in_control .dial__lbl--low {
    visibility: visible;
  }
  .dial.in_control .dial__lbl--high {
    visibility: visible;
  }
  .dial__lbl--ambient {
    font-size: 120px;
    font-weight: bold;
    visibility: visible;
  }
  .dial.in_control .dial__lbl--ambient {
    visibility: hidden;
  }
  .dial__lbl--super--ambient, .dial__lbl--super--target {
    font-size: 40px;
    font-weight: bold;
  }
  .dial__lbl--super--high, .dial__lbl--super--low {
    font-size: 30px;
    font-weight: bold;
  }
  .dial__lbl--ring {
    font-size: 22px;
    font-weight: bold;
  }
  .dial text.dial__lbl--ring-ambient {
    opacity: 0.5;
  }
  .dial__lbl--title {
    font-size: 24px;
  }
  `
  return css;
  }
  