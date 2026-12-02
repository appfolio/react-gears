import assert from 'assert';
import { render, fireEvent, cleanup, getByText, findByText } from '@testing-library/react';
import { shallow, mount } from 'enzyme';
import React from 'react';
import ReactSelect from 'react-select-plus';
import sinon from 'sinon';
import { actionNameFor, expectNoNameContains } from '../../tooling/actionNames';
import Select from './Select';

const OPTIONS = [
  { label: 'Eeny', value: 1 },
  { label: 'Meeny', value: 2 },
  { label: 'Miny', value: 3 },
  { label: 'Moe', value: 4 },
];

async function selectOption(container, optionText) {
  const placeholder = getByText(container, 'Select...');
  fireEvent.mouseDown(placeholder);
  await findByText(container, optionText);
  fireEvent.mouseDown(getByText(container, optionText));
}

describe('<Select />', () => {
  afterEach(cleanup);
  describe('uncontrolled', () => {
    describe('without defaultValue', () => {
      const component = shallow(<Select options={OPTIONS} />);

      it('should have a blank default', () => {
        assert.equal(component.type(), ReactSelect);
        assert.equal(component.prop('value'), null);
        assert(!component.hasClass('select-async'));
      });

      it('should clear input', () => {
        component.simulate('change', null);
        assert.equal(component.prop('value'), null);
      });
    });

    describe('with defaultValue', () => {
      it('should start with default', () => {
        const screen = render(<Select options={OPTIONS} defaultValue={2} />);
        screen.getByText('Meeny');
      });

      it('should update the value when changed', () => {
        const component = shallow(<Select options={OPTIONS} defaultValue={2} />);
        component.simulate('change', 'stuff');
        assert.equal(component.prop('value'), 'stuff');
      });
    });

    it('should call additional onChange', () => {
      const callback = sinon.spy();
      const component = shallow(<Select options={OPTIONS} onChange={callback} />);
      component.simulate('change', 'stuff');

      assert(callback.calledOnce);
      assert(callback.calledWith('stuff'));
    });
  });

  describe('controlled', () => {
    const component = shallow(<Select options={OPTIONS} value={3} defaultValue={2} />);

    it('should render with the given value', () => {
      assert.equal(component.prop('value'), 3);
    });

    it('should not update the value when changed', () => {
      component.simulate('change', OPTIONS[3]);
      assert.equal(component.prop('value'), 3);
    });
  });

  it('should return async options correctly', () => {
    const getOptions = (input, callback) => {
      callback(null, {
        options: [
          { value: 'oogah', label: 'Oogah' },
          { value: 'chaka', label: 'Chaka' },
        ],
        complete: true,
      });
    };

    const component = shallow(<Select loadOptions={getOptions} />);
    assert.equal(component.type(), ReactSelect.Async);
    assert(component.hasClass('select-async'));
  });

  it('should append the async class to the className prop', () => {
    const getOptions = (input, callback) => {
      callback(null, {
        options: [
          { value: 'oogah', label: 'Oogah' },
          { value: 'chaka', label: 'Chaka' },
        ],
        complete: true,
      });
    };

    const component = shallow(<Select loadOptions={getOptions} className="foo bar" />);
    assert.equal(component.type(), ReactSelect.Async);
    assert(component.hasClass('foo'));
    assert(component.hasClass('bar'));
    assert(component.hasClass('select-async'));
  });

  it('should default to single class', () => {
    const component = mount(<Select />).find('.Select');
    assert(component.hasClass('Select--single'));
  });

  it('should append the multi class', () => {
    const component = mount(<Select multi />).find('.Select');
    assert(component.hasClass('Select--multi'));
  });

  it('should support focus', async () => {
    const select = render(<Select options={OPTIONS} />);

    await selectOption(select.container, OPTIONS[3].label);

    const input = select.getByRole('combobox');
    assert.strictEqual(document.activeElement, input);
  });

  it('should render AsyncCreatable if loadOptions and creatable', () => {
    const getOptions = () => {};

    const component = shallow(<Select loadOptions={getOptions} creatable />);
    assert.equal(component.type(), ReactSelect.AsyncCreatable);
  });

  it('should render Creatable if creatable', () => {
    const component = shallow(<Select creatable />);
    assert.equal(component.type(), ReactSelect.Creatable);
  });

  it('should pass name prop', () => {
    const component = mount(<Select name="Yowza" />);
    assert(component.find('input[name="Yowza"]').exists());
  });

  it('should use name prop for underlying hidden input', async () => {
    const select = render(<Select name="Yowza" options={OPTIONS} />);
    const selectNode = select.container.firstChild;

    assert(selectNode.querySelector('input[name="Yowza"]'));
    assert(!selectNode.querySelector('input[name="Yowza"][type="hidden"]'));

    await selectOption(select.container, OPTIONS[3].label);

    assert(selectNode.querySelector('input[name="Yowza"][type="hidden"]'));
  });

  it('should pass inputProps name prop', () => {
    const component = mount(<Select inputProps={{ name: 'Gonzo' }} />);
    assert(component.find('input[name="Gonzo"]').exists());
  });
});

describe('<Select /> RUM action names', () => {
  afterEach(cleanup);

  // Option labels are customer data (tenant and property names).
  const CUSTOMER_OPTIONS = [
    { label: 'Leslie Knope', value: 1 },
    { label: '123 Main St', value: 2 },
    { label: 'Ann Perkins', value: 3, disabled: true },
  ];

  async function openMenu(container) {
    fireEvent.mouseDown(container.querySelector('.Select-control'));
    await findByText(container, 'Ann Perkins');
  }

  it('names options, the remove icon, the arrow and the clear button', async () => {
    const { container } = render(<Select multi options={CUSTOMER_OPTIONS} value={[1, 2]} />);
    await openMenu(container);

    const options = Array.from(container.querySelectorAll('.Select-option'));
    expect(options).toHaveLength(1);
    options.forEach((option) => expect(actionNameFor(option)).toBe('Select option'));
    const removes = Array.from(
      container.querySelectorAll('.Select-multi-value-wrapper i[role="button"]')
    );
    expect(removes).toHaveLength(2);
    removes.forEach((remove) => expect(actionNameFor(remove)).toBe('Remove selection'));
    expect(actionNameFor(container.querySelector('.Select-arrow-zone i'))).toBe(
      'Toggle options menu'
    );
    expect(actionNameFor(container.querySelector('.Select-clear-zone button'))).toBe(
      'Clear selection'
    );
  });

  it('names disabled options too, since their text is customer data', async () => {
    const { container } = render(<Select options={CUSTOMER_OPTIONS} />);
    await openMenu(container);

    const options = Array.from(container.querySelectorAll('.Select-option'));
    expect(options).toHaveLength(3);
    options.forEach((option) => expect(actionNameFor(option)).toBe('Select option'));
  });

  it('never uses an option label as a name', async () => {
    const { container } = render(<Select multi options={CUSTOMER_OPTIONS} value={[1]} />);
    await openMenu(container);

    expectNoNameContains(['Leslie Knope', '123 Main St', 'Ann Perkins'], container);
  });

  // The single value shows the selected option's label, which is customer data.
  it('names the single value display, never by the selected label', () => {
    const { container } = render(<Select options={CUSTOMER_OPTIONS} value={1} />);

    expect(actionNameFor(container.querySelector('.Select-value'))).toBe(
      'Select field opens options'
    );
    expect(actionNameFor(container.querySelector('.Select-value-label'))).toBe(
      'Select field opens options'
    );
    expectNoNameContains(['Leslie Knope', '123 Main St', 'Ann Perkins'], container);
  });

  // Clicking the single value does what clicking the input does, so both carry one name.
  it.each([
    [{}, 'Select field opens options'],
    [{ placeholder: 'Vendor' }, 'Vendor field opens options'],
    [{ 'data-dd-action-name': 'Payee field opens options' }, 'Payee field opens options'],
    [
      { inputProps: { 'data-dd-action-name': 'Owner field opens options' } },
      'Owner field opens options',
    ],
  ])('gives the single value and the input the same name for %p', (extraProps, expected) => {
    const { container } = render(<Select options={CUSTOMER_OPTIONS} value={1} {...extraProps} />);

    expect(actionNameFor(container.querySelector('.Select-value'))).toBe(expected);
    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(expected);
    expectNoNameContains(['Leslie Knope'], container);
  });

  // The arrow zone has no title, so a click on it fell back to the field's text (chip labels).
  it('names the arrow zone around the arrow icon', () => {
    const { container } = render(<Select multi options={CUSTOMER_OPTIONS} value={[1, 2]} />);

    expect(actionNameFor(container.querySelector('.Select-arrow-zone'))).toBe(
      'Toggle options menu'
    );
    expectNoNameContains(['Leslie Knope', '123 Main St'], container);
  });

  it('still uses a caller-supplied valueComponent for the single value', () => {
    const Custom = ({ children }) => <div className="custom-value">{children}</div>;
    const { container } = render(
      <Select options={CUSTOMER_OPTIONS} value={1} valueComponent={Custom} />
    );

    expect(container.querySelector('.custom-value')).not.toBe(null);
    expect(container.querySelector('.Select-value')).toBe(null);
  });

  // Without a label the input's fallback text is the selected values, so it always gets a name.
  it.each([
    [undefined, 'Select field opens options'],
    ['Select...', 'Select field opens options'],
    ['Vendor', 'Vendor field opens options'],
    ['Choose a vendor...', 'Choose a vendor field opens options'],
    [<span key="p">Vendor</span>, 'Select field opens options'],
    ['Choose the vendor who will be paid for this bill', 'Select field opens options'],
  ])('names the input from placeholder %p as "%s"', (placeholder, expected) => {
    const { container } = render(
      <Select options={CUSTOMER_OPTIONS} value={1} placeholder={placeholder} />
    );

    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(expected);
  });

  // The placeholder is used as given, so callers with customer text pass a fixed name.
  it('keeps customer text in a placeholder out of the name when the caller passes one', () => {
    const { container } = render(
      <Select
        options={CUSTOMER_OPTIONS}
        placeholder="Search Leslie Knope..."
        data-dd-action-name="Tenant field opens options"
      />
    );

    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(
      'Tenant field opens options'
    );
    expectNoNameContains(['Leslie Knope'], container);
  });

  it.each([
    ['Vendor \t\t', 'Vendor field opens options'],
    ['Vendor. . .', 'Vendor field opens options'],
    ['Vendor\u2026', 'Vendor field opens options'],
    ['  Vendor  ', 'Vendor field opens options'],
    ['...', 'Select field opens options'],
  ])('trims trailing dots and whitespace from placeholder %p', (placeholder, expected) => {
    const { container } = render(<Select options={CUSTOMER_OPTIONS} placeholder={placeholder} />);

    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(expected);
  });

  it('names a placeholder full of tabs quickly', () => {
    const start = Date.now();
    const { container } = render(
      <Select options={CUSTOMER_OPTIONS} placeholder={`${'\t'.repeat(50000)}x`} />
    );

    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(
      'x field opens options'
    );
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it('names the input of a non-searchable Select', () => {
    const { container } = render(<Select options={CUSTOMER_OPTIONS} searchable={false} />);

    expect(actionNameFor(container.querySelector('.Select-input'))).toBe(
      'Select field opens options'
    );
  });

  // react-select-plus drops unknown props, so the name has to travel through inputProps.
  it('puts a caller-supplied name on the input, and inputProps wins over it', () => {
    const { container, rerender } = render(
      <Select options={CUSTOMER_OPTIONS} data-dd-action-name="Vendor field opens options" />
    );
    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(
      'Vendor field opens options'
    );

    rerender(
      <Select
        options={CUSTOMER_OPTIONS}
        data-dd-action-name="Vendor field opens options"
        inputProps={{ 'data-dd-action-name': 'Payee field opens options' }}
      />
    );
    expect(actionNameFor(container.querySelector('.Select-input input'))).toBe(
      'Payee field opens options'
    );
  });
});
