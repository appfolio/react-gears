import React from 'react';
import { Value } from 'react-select-plus';

const componentsByActionName = new Map();

/**
 * react-select-plus's single value, carrying the Select's RUM action name so the selected
 * option's label (often customer data) never becomes one. react-select-plus passes the value
 * component fixed props only, so the name is bound into the class; classes are cached per name
 * to keep component identity stable across renders.
 */
export default function singleValueWithActionName(actionName) {
  if (!componentsByActionName.has(actionName)) {
    class SelectSingleValue extends Value {
      render() {
        return React.cloneElement(super.render(), { 'data-dd-action-name': actionName });
      }
    }
    componentsByActionName.set(actionName, SelectSingleValue);
  }
  return componentsByActionName.get(actionName);
}
