import React from 'react';
import { ButtonCustomization } from '../types/erp';
import { getButtonAnimClass, getButtonColors } from '../utils/themes';

interface CustomActionBtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  buttons: ButtonCustomization;
  roleVariant: 'save' | 'print' | 'danger' | 'hold' | 'secondary';
}

export function CustomActionBtn({
  buttons,
  roleVariant,
  className = '',
  style,
  children,
  ...rest
}: CustomActionBtnProps) {
  const c = getButtonColors(buttons, roleVariant);
  const animCls = getButtonAnimClass(buttons.animation);

  return (
    <button
      {...rest}
      className={`erp-custom-btn ${animCls} ${className}`}
      style={
        {
          '--btn-bg': c.bg,
          '--btn-hover-bg': c.hoverBg,
          '--btn-text': c.text,
          ...style,
        } as React.CSSProperties
      }
    >
      {children}
    </button>
  );
}
