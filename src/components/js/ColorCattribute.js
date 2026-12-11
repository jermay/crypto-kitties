import Cattribute from './Cattribute';
import { colorObj } from './colors';


export default class ColorCattribute extends Cattribute {
  static NAMES = {
    bodyColor: 'bodyColor',
    accentColor: 'accentColor',
    eyeColor: 'eyeColor',
    earColor: 'earColor',
    decorationMidcolor: 'decorationMidcolor',
    decorationSidescolor: 'decorationSidescolor',
  };

  constructor(props) {
    super({
      defaultValue: 10,
      minValue: 10,
      maxValue: 99,
      digits: 2,
      ...props,
    });
  }

  // the colorObj entry for this value, falling back to the in-range equivalent
  get colorEntry() {
    return colorObj[this.value] || colorObj[this.normalize(this.value)];
  }

  // returns the hex color value
  getCssColor() {
    return this.colorEntry.color;
  }

  get valueName() {
    return this.colorEntry.name;
  }
}
