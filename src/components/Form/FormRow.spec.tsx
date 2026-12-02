import assert from 'assert';
import { render as renderDom } from '@testing-library/react';
import { render, shallow } from 'enzyme';
import React from 'react';
import { actionNameFor } from '../../tooling/actionNames';
import CheckboxInput from '../Checkbox/CheckboxInput';
import Combobox from '../Combobox/Combobox';
import CurrencyInput from '../Input/CurrencyInput';
import DateInput from '../Input/DateInput';
import FileInput from '../Input/FileInput';
import MonthInput from '../Input/MonthInput';
import StaticInput from '../Input/StaticInput';
import RadioInput from '../Radio/RadioInput';
import Select from '../Select/Select';
import FormChoice from './FormChoice';
import FormLabelGroup from './FormLabelGroup';
import FormRow from './FormRow';

describe('<FormRow />', () => {
  describe('by default', () => {
    const component = render(<FormRow label="First Name" id="someID" size="sm" />);

    it('should have a label', () => {
      const labelEl = component.find('label[for=someID]');
      assert.equal(labelEl.text(), 'First Name');
    });

    it('should have an input', () => {
      const inputEl = component.find('input#someID');
      assert.equal(inputEl.attr().type, 'text');
      assert.match(inputEl.attr().class, /sm/);
    });
  });

  describe('with static type', () => {
    const component = shallow(<FormRow label="First Name" type="static" />);

    it('should render a StaticInput', () => {
      const input = component.find(StaticInput);
      assert.equal(input.length, 1);
    });
  });

  describe('with checkbox type', () => {
    const component = shallow(<FormRow label="First Name" type="checkbox" />);

    it('should render a CheckboxInput', () => {
      assert.equal(component.find(CheckboxInput).length, 1);
    });
  });

  describe('with radio type', () => {
    const component = shallow(<FormRow label="First Name" type="radio" />);

    it('should render a RadioInput', () => {
      assert.equal(component.find(RadioInput).length, 1);
    });
  });

  describe('with file type', () => {
    const wrapper = shallow(<FormRow type="file" />);

    it('should render a FileInput', () => {
      assert.equal(wrapper.find(FileInput).length, 1);
    });
  });

  describe('with custom type', () => {
    const Custom = () => <div>Hi</div>;
    const component = shallow(<FormRow label="First Name" type={Custom} />);

    it('should render custom input', () => {
      const custom = component.find(Custom);
      assert.equal(custom.length, 1);
      assert.equal(custom.first().prop('type'), null);
    });

    describe('that does not grok validity', () => {
      const Custom2 = ({ ...props }) => (
        <div>
          {props.valid !== undefined && 'valid!'}
          {props.invalid !== undefined && 'invalid!'}
        </div>
      );

      it('should omit valid/invalid props', () => {
        const component2 = render(<FormRow label="First Name" type={Custom2} feedback="Na brah" />);
        assert.equal(component2.toString().indexOf('valid!'), -1);
        assert.equal(component2.toString().indexOf('invalid!'), -1);
      });
    });
  });

  describe('stacked', () => {
    const component = shallow(<FormRow label="First Name" stacked />);

    it('should have a stacked property', () => {
      const formLabelGroup = component.find(FormLabelGroup);
      assert.equal(formLabelGroup.prop('stacked'), true);
    });
  });

  describe('with custom width', () => {
    const component = shallow(<FormRow label="First Name" width={{ xs: 6, sm: 7 }} />);

    it('should set the FormLabelGroup width', () => {
      const formLabelGroup = component.find(FormLabelGroup);
      assert.deepEqual(formLabelGroup.prop('width'), { xs: 6, sm: 7 });
    });
  });

  describe('with custom labelSize', () => {
    const component = shallow(<FormRow label="First Name" labelSize="sm" />);

    it('should set the FormLabelGroup labelSize', () => {
      const formLabelGroup = component.find(FormLabelGroup);
      assert.equal(formLabelGroup.prop('labelSize'), 'sm');
    });
  });

  describe('with children', () => {
    const component = render(
      <FormRow label="Items" type="checkbox">
        <FormChoice id="cb1" value="A" />
        {false && <FormChoice id="cb2" value="B" />}
        <FormChoice id="cb3" value="C" />
      </FormRow>
    );

    it('should pass type to children', () => {
      const inputEls = component.find('input');
      assert(inputEls.length !== 0);
      inputEls.each((_, inputEl) => {
        assert.equal((inputEl as any).attribs.type, 'checkbox');
      });
    });

    it('should ignore falsy children', () => {
      assert.equal(component.find('input').length, 2);
      assert.equal(component.find('#cb2').length, 0);
    });
  });
});

describe('<FormRow /> RUM action names', () => {
  const inputNames = (container: HTMLElement, selector = 'input, textarea, select') =>
    Array.from(container.querySelectorAll(selector)).map(actionNameFor);

  it.each([
    ['text', 'Due date field focuses'],
    ['textarea', 'Due date field focuses'],
    ['number', 'Due date field focuses'],
    ['email', 'Due date field focuses'],
    ['select', 'Due date field opens options'],
    ['date', 'Due date field opens calendar'],
    ['file', 'Due date field opens file picker'],
    ['checkbox', 'Due date field toggles'],
  ])('names a %s input "<label> field <effect>"', (type, expected) => {
    const { container } = renderDom(<FormRow label="Due date" type={type as any} />);

    expect(inputNames(container)).toEqual([expected]);
  });

  it('names every choice of a checkbox or radio list after the row label', () => {
    const { container, rerender } = renderDom(
      <FormRow label="Pets" type="checkbox">
        <FormChoice value="cat">Leslie Knope</FormChoice>
        <FormChoice value="dog">123 Main St</FormChoice>
      </FormRow>
    );
    expect(inputNames(container)).toEqual(['Pets field toggles', 'Pets field toggles']);

    rerender(
      <FormRow label="Pets" type="radio">
        <FormChoice value="cat">Leslie Knope</FormChoice>
        <FormChoice value="dog">123 Main St</FormChoice>
      </FormRow>
    );
    expect(inputNames(container)).toEqual(['Pets field selects', 'Pets field selects']);
  });

  it.each([
    [
      DateInput,
      'Due date field opens calendar',
      '[data-testid="react-gears-dateinput-inputgroup-input"]',
    ],
    [
      MonthInput,
      'Due date field opens calendar',
      '[data-testid="react-gears-monthinput-dropdowntoggle-input"]',
    ],
    [Select, 'Due date field opens options', '.Select-input input'],
    [Combobox, 'Due date field opens options', '[data-testid="react-gears-combobox-input"]'],
    [CurrencyInput, 'Due date field focuses', 'input'],
  ])('names the input of a %p row', (type: any, expected, selector) => {
    const { container } = renderDom(<FormRow label="Due date" type={type} options={[]} />);

    expect(inputNames(container, selector)).toEqual([expected]);
  });

  // Select names an unlabeled input itself; the FormRow name must still win over that default.
  it('keeps the derived name on a Select row that has a placeholder', () => {
    const { container } = renderDom(
      <FormRow label="Vendor" type={Select} placeholder="Choose a vendor" options={[]} />
    );

    expect(inputNames(container, '.Select-input input')).toEqual(['Vendor field opens options']);
  });

  it('gives a labeled Select row one name on the input and the selected value', () => {
    const { container } = renderDom(
      <FormRow
        label="Vendor"
        type={Select}
        options={[{ label: 'Leslie Knope', value: 1 }]}
        value={1}
      />
    );

    expect(inputNames(container, '.Select-input input, .Select-value')).toEqual([
      'Vendor field opens options',
      'Vendor field opens options',
    ]);
    expect(inputNames(container, '.Select-value-label')).toEqual(['Vendor field opens options']);
  });

  it('gives an unlabeled Select row the Select default on the input and the selected value', () => {
    const { container } = renderDom(
      <FormRow type={Select} options={[{ label: 'Leslie Knope', value: 1 }]} value={1} />
    );

    expect(inputNames(container, '.Select-input input, .Select-value')).toEqual([
      'Select field opens options',
      'Select field opens options',
    ]);
  });

  it('leaves a Select row with a non-string label to the Select default', () => {
    const { container } = renderDom(
      <FormRow label={<span>Leslie Knope</span>} type={Select} options={[]} />
    );

    expect(inputNames(container, '.Select-input input')).toEqual(['Select field opens options']);
  });

  it('does not derive a name from a non-string label', () => {
    const { container } = renderDom(<FormRow label={<span>Leslie Knope</span>} />);

    expect(inputNames(container)).toEqual([null]);
  });

  it('does not derive a name for an unknown input component', () => {
    const Custom = (props: any) => <input {...props} />;
    const { container } = renderDom(<FormRow label="Due date" type={Custom} />);

    expect(inputNames(container)).toEqual([null]);
  });

  it('does not derive a name longer than 48 characters', () => {
    const { container } = renderDom(
      <FormRow label="Estimated date the tenant plans to move out" />
    );

    expect(inputNames(container)).toEqual([null]);
  });

  it('uses actionName over the derived name, without rendering it as an attribute', () => {
    const { container } = renderDom(
      <FormRow label="Vendor" actionName="Vendor field opens vendor picker" />
    );

    expect(inputNames(container)).toEqual(['Vendor field opens vendor picker']);
    expect(container.querySelector('[actionname]')).toBe(null);
  });

  // The label is used as given, so callers with customer text pass a fixed name.
  it('keeps a customer label out of the name when the caller passes actionName', () => {
    const { container } = renderDom(
      <FormRow label="Leslie Knope" actionName="Custom field focuses" />
    );

    expect(inputNames(container)).toEqual(['Custom field focuses']);
    expect(container.innerHTML).not.toMatch(/data-dd-action-name="[^"]*Leslie/);
  });

  it('never replaces a data-dd-action-name the caller passed', () => {
    const { container } = renderDom(
      <FormRow
        label="Vendor"
        actionName="Vendor field opens vendor picker"
        data-dd-action-name="Payee field focuses"
      />
    );

    expect(inputNames(container)).toEqual(['Payee field focuses']);
  });
});
