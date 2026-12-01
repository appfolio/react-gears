import React from 'react';
import { Value } from 'react-select-plus';

/**
 * react-select-plus's single value, with a fixed RUM action name so the selected option's
 * label (often customer data) never becomes one.
 */
export default class SelectSingleValue extends Value {
  render() {
    return React.cloneElement(super.render(), {
      'data-dd-action-name': 'Select field opens options',
    });
  }
}
