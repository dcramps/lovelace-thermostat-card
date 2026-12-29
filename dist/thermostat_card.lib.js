export default class ThermostatUI {
  get container() {
    return this._container
  }

  set dual(val) {
    this._dual = val
  }

  get dual() {
    return this._dual;
  }

  get in_control() {
    return this._in_control;
  }

  get temperature() {
    return {
      low: this._low,
      high: this._high,
      target: this._target,
    }
  }

  get ambient() {
    return this._ambient;
  }

  set temperature(val) {
    this._ambient = val.ambient;
    this._low = val.low;
    this._high = val.high;
    this._target = val.target;
    // Re-evaluate every update: HA nulls setpoints in some modes (e.g. off)
    this.dual = (this._low != null && this._high != null);
  }

  constructor(config) {
    this._config = config;  // need certain options for updates
    this._ticks = [];       // need for dynamic tick updates
    this._dual = false;     // by default is single temperature
    this._container = document.createElement('div');
    this._main_icon = document.createElement('div');
    this._modes_dialog = document.createElement('div');
    config.title = config.title === null || config.title === undefined ? 'Title' : config.title

    this._ic = document.createElement('div');
    this._ic.className = "prop";
    this._ic.innerHTML = `<ha-icon-button id="more" icon="mdi:dots-vertical" class="c_icon" role="button" tabindex="0" aria-disabled="false"></ha-icon-button>`;
    this._container.appendChild(this._ic)

    // this._container.appendChild(this._buildTitle(config.title));
    this._ic.addEventListener('click', () => this.openProp());
    this._container.appendChild(this._load_icon('', ''));
    this.c_body = document.createElement('div');
    this.c_body.className = 'c_body';
    const root = this._buildCore(config.diameter);
    root.appendChild(this._buildDial(config.radius));
    root.appendChild(this._buildTicks(config.num_ticks));
    root.appendChild(this._buildRing(config.radius));
    root.appendChild(this._buildThermoIcon(config.radius));
    root.appendChild(this._buildDialSlot(1));
    root.appendChild(this._buildDialSlot(2));
    root.appendChild(this._buildDialSlot(3));

    root.appendChild(this._buildText(config.radius, 'title', 0));
    root.appendChild(this._buildText(config.radius, 'ambient', 0));
    root.appendChild(this._buildText(config.radius, 'target', 0));
    root.appendChild(this._buildText(config.radius, 'low', -config.radius / 2.5));
    root.appendChild(this._buildText(config.radius, 'high', config.radius / 3));


    this.c_body.appendChild(root);
    this._container.appendChild(this.c_body);
    this._root = root;
    this._setupDragToSet(config.radius);
    this._root.addEventListener('click', () => this._enableControls());
    this._container.appendChild(this._buildDialog());
    this._main_icon.addEventListener('click', () => this._openDialog());
    this._modes_dialog.addEventListener('click', () => this._hideDialog());
    this._updateText('title', config.title);
  }

  updateState(options, hass) {
    const config = this._config;
    const away = options.away || false;
    this.entity = options.entity;
    this.min_value = options.min_value;
    this.max_value = options.max_value;
    this.hvac_state = options.hvac_state;
    this.preset_mode = options.preset_mode;
    this.hvac_modes = options.hvac_modes;
    this.temperature = {
      low: options.target_temperature_low,
      high: options.target_temperature_high,
      target: options.target_temperature,
      ambient: options.ambient_temperature,
    }

    this._updateClass('has_dual', this.dual);
    let tick_label, from, to;
    const tick_indexes = [];
    const ambient_index = SvgUtil.restrictToRange(Math.round((this.ambient - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1);
    const target_index = SvgUtil.restrictToRange(Math.round((this._target - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1);
    const high_index = SvgUtil.restrictToRange(Math.round((this._high - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1);
    const low_index = SvgUtil.restrictToRange(Math.round((this._low - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1);

    // Only some states support dual temp adjustment, even if the hvac is generally dual capable
    let dual_state = (this.hvac_state == "heat_cool") || (this.hvac_state == "off")
    let tick_state = this.hvac_state; // Track effective state for tick coloring

    if (this.dual && dual_state) {
      tick_label = [this._low, this._high, this.ambient].sort((a, b) => a - b);
      this._updateTemperatureSlot(null, 0, `temperature_slot_1`);
      this._updateTemperatureSlot(null, 0, `temperature_slot_2`);
      this._updateTemperatureSlot(null, 0, `temperature_slot_3`);

      switch (this.hvac_state) {
        case 'heat_cool':
          this._load_icon(this.hvac_state, 'sun-snowflake-variant');

          // Always position: low to left of tick (-8), high to right of tick (+8)
          // Ambient positioned based on where it falls relative to setpoints
          if (high_index < ambient_index) {
            // Cooling needed: ambient is highest
            from = high_index;
            to = ambient_index;
            tick_state = 'cool'; // Cooling needed - use blue ticks
            this._updateTemperatureSlot(this._high, 8, `temperature_slot_2`);
            this._updateTemperatureSlot(this.ambient, -8, `temperature_slot_3`);
          } else if (low_index > ambient_index) {
            // Heating needed: ambient is lowest
            from = ambient_index;
            to = low_index;
            tick_state = 'heat'; // Heating needed - use orange ticks
            this._updateTemperatureSlot(this.ambient, 8, `temperature_slot_1`);
            this._updateTemperatureSlot(this._low, -8, `temperature_slot_2`);
          } else {
            // Ambient is between setpoints (comfort zone)
            this._updateTemperatureSlot(this._low, -8, `temperature_slot_1`);
            this._updateTemperatureSlot(this.ambient, 0, `temperature_slot_2`);
            this._updateTemperatureSlot(this._high, 8, `temperature_slot_3`);
          }
          break;

        case 'off':
          this._load_icon(this.hvac_state, 'power');
          // When off, only show ambient temperature, hide setpoints
          this._updateTemperatureSlot(null, 0, `temperature_slot_1`);
          this._updateTemperatureSlot(this.ambient, 0, `temperature_slot_2`);
          this._updateTemperatureSlot(null, 0, `temperature_slot_3`);
          break;
        default:
      }
    } else {
      tick_label = [this._target, this.ambient].sort((a, b) => a - b);
      this._updateTemperatureSlot(tick_label[0], -8, `temperature_slot_1`);
      this._updateTemperatureSlot(tick_label[1], 8, `temperature_slot_2`);

      switch (this.hvac_state) {
        case 'dry':
          this._load_icon(this.hvac_state, 'water-percent');
          break;
        case 'fan_only':
          this._load_icon(this.hvac_state, 'fan');
          break;
        case 'cool':
          this._load_icon(this.hvac_state, 'snowflake');

          if (target_index <= ambient_index) {
            from = target_index;
            to = ambient_index;
          }
          break;
        case 'heat':
          this._load_icon(this.hvac_state, 'fire');

          if (target_index >= ambient_index) {
            from = ambient_index;
            to = target_index;
          }
          break;
        case 'heat_cool':
          this._load_icon(this.hvac_state, 'sun-snowflake-variant');

          if (target_index >= ambient_index) {
            from = ambient_index;
            to = target_index;
          }
          break;
        case 'auto':
          this._load_icon(this.hvac_state, 'atom');

          if (target_index >= ambient_index) {
            from = ambient_index;
            to = target_index;
          }
          break;
        case 'off':
          this._load_icon(this.hvac_state, 'power');
          this._updateTemperatureSlot(null, 0, `temperature_slot_1`);
          this._updateTemperatureSlot(this.ambient, 0, `temperature_slot_2`);
          break;
        default:
          this._load_icon('more', 'dots-horizontal');
      }
    }

    // When off, setpoints are irrelevant (and HA usually reports them as null,
    // which would otherwise clamp to index 0 and draw a large tick at the minimum)
    if (this.hvac_state == 'off') tick_label = [this.ambient];
    tick_label = tick_label.filter(v => v !== null && v !== undefined && v !== '' && !isNaN(v));
    tick_label.forEach(item => tick_indexes.push(SvgUtil.restrictToRange(Math.round((item - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1)));
    this._updateTicks(from, to, tick_indexes, tick_state);
    this._updateText('ambient', this.ambient);
    this._updateEdit(false);
    this._updateDialog(this.hvac_modes, hass);
  }

  _updateEdit(show_edit) {
    SvgUtil.setClass(this._root, 'dial--edit', show_edit);
  }

  _enableControls() {
    const config = this._config;
    this._in_control = true;
    this._updateClass('in_control', this.in_control);
    if (this._timeoutHandler) clearTimeout(this._timeoutHandler);
    this._updateEdit(true);
    this._updateText('target', this.temperature.target);
    this._updateText('low', this.temperature.low);
    this._updateText('high', this.temperature.high);
    this._timeoutHandler = setTimeout(() => {
      this._updateText('ambient', this.ambient);
      this._updateEdit(false);
      this._in_control = false;
      this._updateClass('in_control', this.in_control);
      config.control();
    }, config.pending * 1000);
  }

  _updateClass(class_name, flag) {
    SvgUtil.setClass(this._root, class_name, flag);
  }

  _updateText(id, value) {
    const lblTarget = this._root.querySelector(`#${id}`).querySelectorAll('tspan');
    if (value) {
      if (value % 1 != 0) {
        lblTarget[0].textContent = Number(value).toFixed(1);
      } else {
        lblTarget[0].textContent = Math.floor(value);
      }
      lblTarget[1].textContent = '';
    }

    if (this.in_control && id == 'target' && this.dual) {
      lblTarget[0].textContent = '·';
    }

    if (id == 'title') {
      lblTarget[0].textContent = value;
      lblTarget[1].textContent = '';
    }
  }

  // Setpoints currently drawn on the ring (none when off)
  _visibleSetpoints() {
    if (this.hvac_state == 'off') return [];
    const dualActive = this.dual && this.hvac_state == 'heat_cool';
    return (dualActive ? [this._low, this._high] : [this._target]).filter(s => s != null);
  }

  // True when a ring value is the current temperature and not also a setpoint.
  // If they coincide, the marker counts as the setpoint and stays fully opaque.
  _isAmbientOnly(value) {
    if (value == null || this.ambient == null || Number(value) != Number(this.ambient)) return false;
    return !this._visibleSetpoints().some(s => Number(s) == Number(value));
  }

  _updateTemperatureSlot(value, offset, slot) {
    const config = this._config;
    const lblSlot1 = this._root.querySelector(`#${slot}`)
    lblSlot1.textContent = value != null ? SvgUtil.superscript(value) : '';
    lblSlot1.classList.toggle('dial__lbl--ring-ambient', this._isAmbientOnly(value));

    const peggedValue = SvgUtil.restrictToRange(value, this.min_value, this.max_value);
    const position = [config.radius, config.ticks_outer_radius - (config.ticks_outer_radius - config.ticks_inner_radius) / 2];
    let degs = config.tick_degrees * (peggedValue - this.min_value) / (this.max_value - this.min_value) - config.offset_degrees + offset;
    const pos = SvgUtil.rotatePoint(position, degs, [config.radius, config.radius]);
    SvgUtil.attributes(lblSlot1, {
      x: pos[0],
      y: pos[1]
    });
  }

  _updateColor(state, preset_mode) {
    if (Object.prototype.toString.call(preset_mode) === "[object String]") {
      if (state != 'off' && preset_mode.toLowerCase() == 'idle')
        state = 'idle'
      this._root.classList.forEach(c => {
        if (c.indexOf('dial--state--') != -1)
          this._root.classList.remove(c);
      });
      this._root.classList.add('dial--state--' + state);
    }
  }

  _updateTicks(from, to, large_ticks, hvac_state) {
    const config = this._config;

    // Calculate tick length and create smaller version for half-degree ticks
    const tickLength = config.ticks_inner_radius - config.ticks_outer_radius;
    const smallTickInner = config.ticks_outer_radius + tickLength * (2/3);

    const tickPoints = [
      [config.radius - 1, config.ticks_outer_radius],
      [config.radius + 1, config.ticks_outer_radius],
      [config.radius + 1, config.ticks_inner_radius],
      [config.radius - 1, config.ticks_inner_radius]
    ];
    const tickPointsSmall = [
      [config.radius - 1, config.ticks_outer_radius],
      [config.radius + 1, config.ticks_outer_radius],
      [config.radius + 1, smallTickInner],
      [config.radius - 1, smallTickInner]
    ];
    const tickPointsLarge = [
      [config.radius - 1.5, config.ticks_outer_radius],
      [config.radius + 1.5, config.ticks_outer_radius],
      [config.radius + 1.5, config.ticks_inner_radius + 20],
      [config.radius - 1.5, config.ticks_inner_radius + 20]
    ];

    // Current-temperature tick gets faded unless a setpoint shares its tick
    const toIndex = (t) => SvgUtil.restrictToRange(Math.round((t - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 0, config.num_ticks - 1);
    const ambientIndex = this.ambient != null ? toIndex(this.ambient) : null;
    const fadeAmbientTick = ambientIndex != null && !this._visibleSetpoints().map(toIndex).includes(ambientIndex);

    this._ticks.forEach((tick, index) => {
      let isLarge = false;
      let isActive = (from !== null && from !== undefined && index >= from && index <= to) ? 'active ' + hvac_state : '';
      large_ticks.forEach(i => isLarge = isLarge || (index == i));
      if (isLarge) isActive += ' large';
      if (isLarge && fadeAmbientTick && index === ambientIndex) isActive += ' ambient';
      const theta = config.tick_degrees / (config.num_ticks - 1);
      
      // Determine if this is a half-degree tick (odd index = half degree)
      const isHalfDegree = index % 2 === 1;
      let points = tickPoints;
      if (isLarge) points = tickPointsLarge;
      else if (isHalfDegree) points = tickPointsSmall;
      
      SvgUtil.attributes(tick, {
        d: SvgUtil.pointsToPath(SvgUtil.rotatePoints(points, index * theta - config.offset_degrees, [config.radius, config.radius])),
        class: isActive
      });
    });
  }

  _updateDialog(modes, hass) {
    this._modes_dialog.innerHTML = "";
    // Fixed overlay order (3 per row): heat_cool, heat, cool first; off always last on its own
    const MODE_ORDER = ['heat_cool', 'heat', 'cool', 'auto', 'dry', 'fan_only'];
    const rank = (m) => m === 'off' ? Infinity : (MODE_ORDER.indexOf(m) + 1 || MODE_ORDER.length + 1);
    modes = [...(modes || [])].sort((a, b) => rank(a) - rank(b));
    for (var i = 0; i < modes.length; i++) {
      let icon;
      let mode = modes[i];
      switch (mode) {
        case 'dry':
          icon = 'water-percent';
          break;
        case 'fan_only':
          icon = 'fan';
          break;
        case 'cool':
          icon = 'snowflake';
          break;
        case 'heat':
          icon = 'fire';
          break;
        case 'auto':
          icon = 'atom';
          break;
        case 'heat_cool':
          icon = 'sun-snowflake-variant';
          break;
        case 'off':
          icon = 'power';
          break;
        default:
          icon = 'help';
      }
      let d = document.createElement('span');
      d.innerHTML = `<ha-icon class="modeicon ${mode}" icon="mdi:${icon}"></ha-icon>`
      d.addEventListener('click', (e) => this._setMode(e, mode, hass));
      //this._modes[i].push(d);
      this._modes_dialog.appendChild(d)
    }
  }

  _buildCore(diameter) {
    return SvgUtil.createSVGElement('svg', {
      width: '100%',
      height: '100%',
      viewBox: '0 0 ' + diameter + ' ' + diameter,
      class: 'dial'
    })
  }

  openProp() {
    this._config.propWin(this.entity.entity_id)
  }

  _openDialog() {
    this._modes_dialog.className = "dialog modes";
    this._positionDialog();
    // HA can resize the card at any time (layout changes, window resize): keep the overlay on the dial
    if (!this._dialogResizeObserver && window.ResizeObserver) {
      this._dialogResizeObserver = new ResizeObserver(() => {
        if (!this._modes_dialog.classList.contains('hide')) this._positionDialog();
      });
      this._dialogResizeObserver.observe(this._root);
    }
  }

  // Size and centre the overlay on the dial circle as actually rendered, measured
  // from the live SVG, rather than assuming the dial's CSS size.
  _positionDialog() {
    const dialog = this._modes_dialog;
    const parent = dialog.offsetParent; // containing block of the absolutely positioned overlay
    if (!parent) return;
    const svg = this._root.getBoundingClientRect();
    const vb = this._root.viewBox.baseVal;
    if (!svg.width || !svg.height || !vb || !vb.width || !vb.height) return;
    // the viewBox is fitted into the SVG box with the default preserveAspectRatio (xMidYMid meet)
    const scale = Math.min(svg.width / vb.width, svg.height / vb.height);
    const radius = this._config.radius;
    const cx = svg.left + (svg.width - vb.width * scale) / 2 + (radius - vb.x) * scale;
    const cy = svg.top + (svg.height - vb.height * scale) / 2 + (radius - vb.y) * scale;
    const p = parent.getBoundingClientRect();
    // getBoundingClientRect is after CSS transforms; convert back to the parent's own pixels
    const sx = parent.offsetWidth ? p.width / parent.offsetWidth : 1;
    const sy = parent.offsetHeight ? p.height / parent.offsetHeight : 1;
    Object.assign(dialog.style, {
      position: 'absolute',
      left: ((cx - p.left) / sx - parent.clientLeft) + 'px',
      top: ((cy - p.top) / sy - parent.clientTop) + 'px',
      width: (2 * radius * scale / sx) + 'px',
      height: (2 * radius * scale / sy) + 'px',
      minWidth: '0',
      maxWidth: 'none',
      margin: '0',
      transform: 'translate(-50%, -50%)',
    });
    // lets CSS size the mode icons in absolute units relative to the dial
    dialog.style.setProperty('--dialog-size', (2 * radius * scale / sx) + 'px');
  }

  _hideDialog() {
    this._modes_dialog.className = "dialog modes hide";
  }

  _setMode(e, mode, hass) {
    hass.callService('climate', 'set_hvac_mode', {
      entity_id: this._config.entity,
      hvac_mode: mode,
    });
    this._hideDialog();
    e.stopPropagation();
  }

  _load_icon(state, ic_name) {
    let ic_dot = 'dot_r'
    if (ic_name == '') {
      ic_dot = 'dot_h'
    }

    this._main_icon.innerHTML = `
      <div class="climate_info">
        <div class="mode_color"><span class="${ic_dot}"></span></div>
        <div class="modes"><ha-icon class="${state}" icon="mdi:${ic_name}"></ha-icon></div>
      </div>
    `;
    return this._main_icon;
  }

  _buildDialog() {
    this._modes_dialog.className = "dialog modes hide";
    return this._modes_dialog;
  }

  // build black dial
  _buildDial(radius) {
    return SvgUtil.createSVGElement('circle', {
      cx: radius,
      cy: radius,
      r: radius,
      class: 'dial__shape'
    })
  }

  // build arc ring around ticks area
  _buildRing(radius) {
    const config = this._config;
    const startAngle = 360 - config.offset_degrees;
    const endAngle = startAngle + config.tick_degrees;
    return SvgUtil.createSVGElement('path', {
      d: SvgUtil.arcDonutPath(radius, radius, radius - 4, radius - 8, startAngle, endAngle),
      class: 'dial__editableIndicator',
    })
  }

  _buildTicks(num_ticks) {
    const tick_element = SvgUtil.createSVGElement('g', {
      class: 'dial__ticks'
    });
    for (let i = 0; i < num_ticks; i++) {
      const tick = SvgUtil.createSVGElement('path', {})
      this._ticks.push(tick);
      tick_element.appendChild(tick);
    }
    return tick_element;
  }

  _buildThermoIcon(radius) {
    const thermoScale = radius / 3 / 100;
    const thermoDef = 'M 37.999 38.261 V 7 c 0 -3.859 -3.141 -7 -7 -7 s -7 3.141 -7 7 v 31.261 c -3.545 2.547 -5.421 6.769 -4.919 11.151 c 0.629 5.482 5.066 9.903 10.551 10.512 c 0.447 0.05 0.895 0.074 1.339 0.074 c 2.956 0 5.824 -1.08 8.03 -3.055 c 2.542 -2.275 3.999 -5.535 3.999 -8.943 C 42.999 44.118 41.14 40.518 37.999 38.261 Z M 37.666 55.453 c -2.146 1.921 -4.929 2.8 -7.814 2.482 c -4.566 -0.506 -8.261 -4.187 -8.785 -8.752 c -0.436 -3.808 1.28 -7.471 4.479 -9.56 l 0.453 -0.296 V 38 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 v -3 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 v -3 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 v -3 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 v -3 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 v -3 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 h -1 V 8 h 1 c 0.553 0 1 -0.447 1 -1 s -0.447 -1 -1 -1 H 26.1 c 0.465 -2.279 2.484 -4 4.899 -4 c 2.757 0 5 2.243 5 5 v 1 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 3 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 3 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 3 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 3 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 3 h -1 c -0.553 0 -1 0.447 -1 1 s 0.447 1 1 1 h 1 v 4.329 l 0.453 0.296 c 2.848 1.857 4.547 4.988 4.547 8.375 C 40.999 50.841 39.784 53.557 37.666 55.453 Z'.split(' ').map((x) => isNaN(x) ? x : x * thermoScale).join(' ');
    const translate = [radius - (thermoScale * 100 * 0.3), radius * 1.65]
    return SvgUtil.createSVGElement('path', {
      class: 'dial__ico__thermo',
      d: thermoDef,
      transform: 'translate(' + translate[0] + ',' + translate[1] + ')'
    });
  }

  _buildDialSlot(index) {
    return SvgUtil.createSVGElement('text', {
      class: 'dial__lbl dial__lbl--ring',
      id: `temperature_slot_${index}`
    })
  }

  _buildText(radius, name, offset) {
    const target = SvgUtil.createSVGElement('text', {
      x: radius + offset,
      y: radius - (name == 'title' ? radius / 2 : 0),
      class: `dial__lbl dial__lbl--${name}`,
      id: name
    });
    const text = SvgUtil.createSVGElement('tspan', {
    });
    // hack
    if (name == 'target' || name == 'ambient') offset += 20;
    const superscript = SvgUtil.createSVGElement('tspan', {
      x: radius + radius / 3.1 + offset,
      y: radius - radius / 6,
      class: `dial__lbl--super--${name}`
    });
    target.appendChild(text);
    target.appendChild(superscript);
    return target;
  }

  _setupDragToSet(radius) {
    this._isDragging = false;
    this._dragTarget = null;
    this._dragStartTemp = null;
    this._dragStartAngle = null;
    
    const getEventPosition = (e) => {
      if (e.touches && e.touches.length > 0) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
      return { x: e.clientX, y: e.clientY };
    };

    const getAngleFromPosition = (x, y) => {
      const rect = this._root.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const dx = x - centerX;
      const dy = y - centerY;
      
      let angle = Math.atan2(dy, dx) * (180 / Math.PI);
      angle = angle + 90;
      if (angle < 0) angle += 360;
      
      return angle;
    };

    const temperatureToAngle = (temp) => {
      const config = this._config;
      const tempRange = this.max_value - this.min_value;
      let angle = ((temp - this.min_value) / tempRange) * config.tick_degrees;
      angle = angle + (270 - config.offset_degrees);
      if (angle >= 360) angle -= 360;
      return angle;
    };

    const angleToTemperature = (angle) => {
      const config = this._config;
      const startAngle = 270 - config.offset_degrees;
      let normalizedAngle = angle - startAngle;
      
      if (normalizedAngle < 0) normalizedAngle += 360;
      if (normalizedAngle > 360) normalizedAngle -= 360;
      
      if (normalizedAngle > config.tick_degrees) {
        const distToStart = normalizedAngle > 180 ? 360 - normalizedAngle : normalizedAngle;
        const distToEnd = Math.abs(normalizedAngle - config.tick_degrees);
        normalizedAngle = distToStart < distToEnd ? 0 : config.tick_degrees;
      }
      
      const tempRange = this.max_value - this.min_value;
      let temp = this.min_value + (normalizedAngle / config.tick_degrees) * tempRange;
      temp = Math.round(temp / config.step) * config.step;
      
      return SvgUtil.restrictToRange(temp, this.min_value, this.max_value);
    };

    const isClickOnSlot = (pos, slotId) => {
      const slot = this._root.querySelector(`#${slotId}`);
      if (!slot || !slot.textContent) return false;
      
      const bbox = slot.getBoundingClientRect();
      const padding = 20;
      
      return pos.x >= bbox.left - padding && 
             pos.x <= bbox.right + padding && 
             pos.y >= bbox.top - padding && 
             pos.y <= bbox.bottom + padding;
    };

    const getSlotValue = (slotId) => {
      const slot = this._root.querySelector(`#${slotId}`);
      return slot ? parseFloat(slot.textContent) : NaN;
    };

    const isDualState = () => {
      return this.dual && (this.hvac_state == 'heat_cool' || this.hvac_state == 'off');
    };

    const handleDragStart = (e) => {
      const pos = getEventPosition(e);
      
      for (const slotId of ['temperature_slot_1', 'temperature_slot_2', 'temperature_slot_3']) {
        if (isClickOnSlot(pos, slotId)) {
          const slotValue = getSlotValue(slotId);
          if (isNaN(slotValue)) continue;
          
          if (isDualState()) {
            if (Math.abs(slotValue - this._low) < 0.1) {
              this._dragTarget = 'low';
              this._dragStartTemp = this._low;
            } else if (Math.abs(slotValue - this._high) < 0.1) {
              this._dragTarget = 'high';
              this._dragStartTemp = this._high;
            } else {
              continue;
            }
          } else {
            if (Math.abs(slotValue - this._target) < 0.1) {
              this._dragTarget = 'target';
              this._dragStartTemp = this._target;
            } else {
              continue;
            }
          }
          
          // Record where we started dragging from
          this._dragStartAngle = getAngleFromPosition(pos.x, pos.y);
          this._isDragging = true;
          this._enableControls();
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }
    };

    const handleDragMove = (e) => {
      if (!this._isDragging || !this._dragTarget) return;
      
      // Reset the timeout while dragging
      this._enableControls();
      
      const pos = getEventPosition(e);
      const currentAngle = getAngleFromPosition(pos.x, pos.y);
      
      // Calculate how much the angle has changed from where we started
      let angleDelta = currentAngle - this._dragStartAngle;
      
      // Handle wrap-around (e.g., going from 350 to 10 degrees)
      if (angleDelta > 180) angleDelta -= 360;
      if (angleDelta < -180) angleDelta += 360;
      
      // Convert the starting temp to angle, add the delta, convert back to temp
      const startTempAngle = temperatureToAngle(this._dragStartTemp);
      let newAngle = startTempAngle + angleDelta;
      
      // Normalize angle
      if (newAngle < 0) newAngle += 360;
      if (newAngle >= 360) newAngle -= 360;
      
      const temp = angleToTemperature(newAngle);
      const config = this._config;

      // Helper to calculate tick index from temperature
      const tempToTickIndex = (t) => SvgUtil.restrictToRange(
        Math.round((t - this.min_value) / (this.max_value - this.min_value) * (config.num_ticks - 1)), 
        0, config.num_ticks - 1
      );
      
      if (this._dragTarget === 'target') {
        this._target = temp;
        this._updateText('target', this._target);
        const temps = [this._target, this._ambient].sort((a, b) => a - b);
        this._updateTemperatureSlot(temps[0], -8, 'temperature_slot_1');
        this._updateTemperatureSlot(temps[1], 8, 'temperature_slot_2');
        
        // Update arc segment
        const target_index = tempToTickIndex(this._target);
        const ambient_index = tempToTickIndex(this._ambient);
        let from = null, to = null;
        if (this.hvac_state === 'cool' && target_index <= ambient_index) {
          from = target_index; to = ambient_index;
        } else if ((this.hvac_state === 'heat' || this.hvac_state === 'auto') && target_index >= ambient_index) {
          from = ambient_index; to = target_index;
        }
        const tick_indexes = temps.map(t => tempToTickIndex(t));
        this._updateTicks(from, to, tick_indexes, this.hvac_state);
      } else if (this._dragTarget === 'low') {
        this._low = temp;
        if ((this._low + config.idle_zone) >= this._high) {
          this._low = this._high - config.idle_zone;
        }
        this._updateText('low', this._low);
        // Update all 3 slots based on sorted positions
        const temps = [this._low, this._high, this._ambient].sort((a, b) => a - b);
        this._updateTemperatureSlot(temps[0], -8, 'temperature_slot_1');
        this._updateTemperatureSlot(temps[1], 0, 'temperature_slot_2');
        this._updateTemperatureSlot(temps[2], 8, 'temperature_slot_3');
        
        // Update arc segment
        const low_index = tempToTickIndex(this._low);
        const high_index = tempToTickIndex(this._high);
        const ambient_index = tempToTickIndex(this._ambient);
        let from = null, to = null;
        let tick_state = this.hvac_state;
        if (high_index < ambient_index) {
          from = high_index; to = ambient_index;
          tick_state = 'cool';
        } else if (low_index > ambient_index) {
          from = ambient_index; to = low_index;
          tick_state = 'heat';
        }
        const tick_indexes = temps.map(t => tempToTickIndex(t));
        this._updateTicks(from, to, tick_indexes, tick_state);
      } else if (this._dragTarget === 'high') {
        this._high = temp;
        if ((this._high - config.idle_zone) <= this._low) {
          this._high = this._low + config.idle_zone;
        }
        this._updateText('high', this._high);
        // Update all 3 slots based on sorted positions
        const temps = [this._low, this._high, this._ambient].sort((a, b) => a - b);
        this._updateTemperatureSlot(temps[0], -8, 'temperature_slot_1');
        this._updateTemperatureSlot(temps[1], 0, 'temperature_slot_2');
        this._updateTemperatureSlot(temps[2], 8, 'temperature_slot_3');
        
        // Update arc segment
        const low_index = tempToTickIndex(this._low);
        const high_index = tempToTickIndex(this._high);
        const ambient_index = tempToTickIndex(this._ambient);
        let from = null, to = null;
        let tick_state = this.hvac_state;
        if (high_index < ambient_index) {
          from = high_index; to = ambient_index;
          tick_state = 'cool';
        } else if (low_index > ambient_index) {
          from = ambient_index; to = low_index;
          tick_state = 'heat';
        }
        const tick_indexes = temps.map(t => tempToTickIndex(t));
        this._updateTicks(from, to, tick_indexes, tick_state);
      }
      
      e.preventDefault();
    };

    const handleDragEnd = (e) => {
      if (this._isDragging) {
        this._isDragging = false;
        this._dragTarget = null;
        this._dragStartTemp = null;
        this._dragStartAngle = null;
      }
    };

    // Mouse events on the root to catch clicks on slots
    this._root.addEventListener('mousedown', handleDragStart);
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);

    // Touch events
    this._root.addEventListener('touchstart', handleDragStart, { passive: false });
    document.addEventListener('touchmove', handleDragMove, { passive: false });
    document.addEventListener('touchend', handleDragEnd);
  }

}

class SvgUtil {
  static createSVGElement(tag, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    this.attributes(element, attributes)
    return element;
  }
  static attributes(element, attrs) {
    for (let i in attrs) {
      element.setAttribute(i, attrs[i]);
    }
  }
  // Rotate a cartesian point about given origin by X degrees
  static rotatePoint(point, angle, origin) {
    const radians = angle * Math.PI / 180;
    const x = point[0] - origin[0];
    const y = point[1] - origin[1];
    const x1 = x * Math.cos(radians) - y * Math.sin(radians) + origin[0];
    const y1 = x * Math.sin(radians) + y * Math.cos(radians) + origin[1];
    return [x1, y1];
  }
  // Rotate an array of cartesian points about a given origin by X degrees
  static rotatePoints(points, angle, origin) {
    return points.map((point) => this.rotatePoint(point, angle, origin));
  }
  // Given an array of points, return an SVG path string representing the shape they define
  static pointsToPath(points) {
    return points.map((point, iPoint) => (iPoint > 0 ? 'L' : 'M') + point[0] + ' ' + point[1]).join(' ') + 'Z';
  }
  static circleToPath(cx, cy, r) {
    return [
      "M", cx, ",", cy,
      "m", 0 - r, ",", 0,
      "a", r, ",", r, 0, 1, ",", 0, r * 2, ",", 0,
      "a", r, ",", r, 0, 1, ",", 0, 0 - r * 2, ",", 0,
      "z"
    ].join(' ').replace(/\s,\s/g, ",");
  }
  static donutPath(cx, cy, rOuter, rInner) {
    return this.circleToPath(cx, cy, rOuter) + " " + this.circleToPath(cx, cy, rInner);
  }

  static arcDonutPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
    // Convert angles to radians (angles are in degrees, 0 = top, clockwise)
    const toRad = (deg) => (deg - 90) * Math.PI / 180;
    const startRad = toRad(startAngle);
    const endRad = toRad(endAngle);
    
    // Calculate points
    const outerStart = { x: cx + rOuter * Math.cos(startRad), y: cy + rOuter * Math.sin(startRad) };
    const outerEnd = { x: cx + rOuter * Math.cos(endRad), y: cy + rOuter * Math.sin(endRad) };
    const innerStart = { x: cx + rInner * Math.cos(startRad), y: cy + rInner * Math.sin(startRad) };
    const innerEnd = { x: cx + rInner * Math.cos(endRad), y: cy + rInner * Math.sin(endRad) };
    
    // Determine if arc is greater than 180 degrees
    const largeArc = (endAngle - startAngle) > 180 ? 1 : 0;
    
    // Build path: outer arc, line to inner, inner arc (reverse), close
    return [
      'M', outerStart.x, outerStart.y,
      'A', rOuter, rOuter, 0, largeArc, 1, outerEnd.x, outerEnd.y,
      'L', innerEnd.x, innerEnd.y,
      'A', rInner, rInner, 0, largeArc, 0, innerStart.x, innerStart.y,
      'Z'
    ].join(' ');
  }

  static superscript(n) {

    if ((n - Math.floor(n)) !== 0)
      n = Number(n).toFixed(1);;
    const x = `${n}${n == 0 ? '' : ''}`;
    return x;
  }

  // Restrict a number to a min + max range
  static restrictToRange(val, min, max) {
    if (val < min) return min;
    if (val > max) return max;
    return val;
  }
  static setClass(el, className, state) {


    el.classList[state ? 'add' : 'remove'](className);
  }

  static anglesToSectors(radius, startAngle, angle) {
    let aRad = 0 // Angle in Rad
    let z = 0 // Size z
    let x = 0 // Side x
    let X = 0 // SVG X coordinate
    let Y = 0 // SVG Y coordinate
    const aCalc = (angle > 180) ? 360 - angle : angle;
    aRad = aCalc * Math.PI / 180;
    z = Math.sqrt(2 * radius * radius - (2 * radius * radius * Math.cos(aRad)));
    if (aCalc <= 90) {
      x = radius * Math.sin(aRad);
    }
    else {
      x = radius * Math.sin((180 - aCalc) * Math.PI / 180);
    }
    Y = Math.sqrt(z * z - x * x);
    if (angle <= 180) {
      X = radius + x;
    }
    else {
      X = radius - x;
    }
    return {
      L: radius,
      X: X,
      Y: Y,
      R: startAngle
    }
  }
}