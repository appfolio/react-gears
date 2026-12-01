import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { actionNameFor, expectNoNameContains } from '../../tooling/actionNames';
import TreeItem from './TreeItem';

describe('<TreeItem />', () => {
  let props;
  beforeEach(() => {
    props = {
      className: 'js-tree-item',
      indent: 2,
      label: (item) => <>Item - {item}</>,
      option: {
        item: 'X',
        children: [
          {
            item: 'Y',
            children: undefined,
            selected: false,
          },
        ],
        selected: false,
      },
      selectable: true,
      updateOption: jest.fn(),
    };
  });

  it('should render correctly', () => {
    const { container } = render(<TreeItem {...props} />);

    expect(container.querySelector('.js-tree-item')).toBeInTheDocument();
    expect(screen.queryByText('Item - X')).toBeTruthy();
    fireEvent.click(container.querySelector('.rg-treeitem-checkbox'));
    expect(props.updateOption).toHaveBeenCalled();
  });
});

describe('<TreeItem /> RUM action names', () => {
  // The icon-only expand button and the unlabeled checkbox would otherwise be named by the
  // row's label, which is customer data.
  it('names the expand button and the checkbox, never by the label', () => {
    const { container } = render(
      <TreeItem
        label={(item) => item}
        option={{ item: 'Leslie Knope', expanded: false, children: [{ item: '123 Main St' }] }}
        selectable
        updateOption={() => {}}
      />
    );

    expect(actionNameFor(screen.getByTestId('react-gears-treeitem-button'))).toBe(
      'Toggle tree item'
    );
    expect(actionNameFor(screen.getByTestId('react-gears-treeitem-input-checkbox'))).toBe(
      'Select tree item'
    );
    expect(actionNameFor(container.querySelector('.list-group-item'))).toBe(null);
    expectNoNameContains(['Leslie Knope', '123 Main St'], container);
  });
});
