
export default class Cattribute {
  static NAMES = {
    eyeShape: 'eyeShape',
    decorationPattern: 'decorationPattern',
    decorationSidescolor: 'decorationSidescolor',
    animation: 'animation',
    lastNum: 'lastNum',
  };

  static TYPES = {
    basic: 'basic',
    cattribute: 'cattribute',
  };

  constructor(props) {
    this.name = props.name;
    this.valueNames = props.valueNames || {};
    this.displayName = props.displayName;
    this.minValue = props.minValue;
    this.maxValue = props.maxValue;
    this.digits = props.digits;
    this.defaultValue = props.defaultValue;
    this.value = props.value || props.defaultValue;
    this.type = props.type || 'cattribute';
  }

  // Maps an out-of-range gene into [minValue, maxValue] with modulo, the way the contract
  // should have when it picked random genes. In-range values are returned unchanged.
  // Some kitties bred by the old contract have out-of-range genes (e.g. eye shape 0 or 9).
  normalize(value) {
    const num = Number(value);
    if (!Number.isInteger(num) || num < 0) {
      return this.defaultValue;
    }
    if (num >= this.minValue && num <= this.maxValue) {
      return num;
    }
    const range = this.maxValue - this.minValue + 1;
    return this.minValue + (num % range);
  }

  get strValue() {
    return String(this.value).padStart(this.digits, '0');
  }

  get valueName() {
    const val = this.strValue;
    return this.valueNames[val] || val;
  }
}
