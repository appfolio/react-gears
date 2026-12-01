import classnames from 'classnames';
import React, { useState, useRef } from 'react';
import ReactSelect from 'react-select-plus';
import Close from '../Button/Close';
import SelectArrow from './SelectArrow';
import SelectMultiValue from './SelectMultiValue';
import Option from './SelectOption.js';
import singleValueWithActionName from './SelectSingleValue';

const getSelectArrow = (isOpen, arrowRenderer) => (
  <SelectArrow isOpen={isOpen} render={arrowRenderer} />
);

const DEFAULT_ACTION_NAME = 'Select field opens options';
const MAX_ACTION_NAME_LENGTH = 48;

// Without a name, RUM falls back to the field's text, which includes the selected values.
function defaultActionName(placeholder) {
  if (typeof placeholder !== 'string' || placeholder === ReactSelect.defaultProps.placeholder) {
    return DEFAULT_ACTION_NAME;
  }
  const label = placeholder.replace(/[.\u2026\s]+$/, '').trim();
  const name = `${label} field opens options`;
  return label && name.length <= MAX_ACTION_NAME_LENGTH ? name : DEFAULT_ACTION_NAME;
}

const getCloseButton = () => (
  <Close
    className="d-flex"
    data-dd-action-name="Clear selection"
    tabIndex={-1}
    style={{ fontSize: '.5rem' }}
  />
);

const Select = ({
  arrowRenderer,
  className,
  defaultValue,
  inputProps,
  valueComponent,
  'data-dd-action-name': actionName,
  ...props
}) => {
  const [value, setValue] = useState(props.value || defaultValue);

  // Store last props.value and call setValue when it changes.
  // This is not correct behavior for controlled components but consumers rely on it.
  const lastPropsValue = useRef(props.value);
  if (!Object.is(props.value, lastPropsValue.current)) {
    lastPropsValue.current = props.value;
    setValue(props.value);
  }

  const onChange = (newValue) => {
    setValue(newValue);
    props.onChange?.(newValue);
  };

  let SelectElement = ReactSelect;
  if (props.loadOptions && props.creatable) {
    SelectElement = ReactSelect.AsyncCreatable;
  } else if (props.loadOptions) {
    SelectElement = ReactSelect.Async;
  } else if (props.creatable) {
    SelectElement = ReactSelect.Creatable;
  }
  const classNames = classnames(className, { 'select-async': props.loadOptions });
  const resolvedActionName =
    inputProps?.['data-dd-action-name'] ?? actionName ?? defaultActionName(props.placeholder);
  const valueComponentRenderer =
    valueComponent ||
    (props.multi ? SelectMultiValue : singleValueWithActionName(resolvedActionName));

  return (
    <SelectElement
      arrowRenderer={({ isOpen }) => getSelectArrow(isOpen, arrowRenderer)}
      className={classNames}
      clearRenderer={getCloseButton}
      inputProps={{ name: props.name, ...inputProps, 'data-dd-action-name': resolvedActionName }}
      optionComponent={Option}
      valueComponent={valueComponentRenderer}
      {...props}
      onChange={onChange}
      value={props.value || value}
    />
  );
};

Select.displayName = 'Select';

export default Select;
