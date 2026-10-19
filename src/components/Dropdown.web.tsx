import React, { createElement } from 'react';
import { View, StyleSheet } from 'react-native';

export function Dropdown({ selectedValue, onValueChange, items, style }: any) {
  return (
    <View style={[styles.container, style]}>
      {createElement(
        'select',
        {
          value: selectedValue,
          onChange: (e: any) => onValueChange(e.target.value),
          style: {
            width: '100%',
            height: '100%',
            borderWidth: 0,
            backgroundColor: 'transparent',
            outline: 'none',
            fontSize: '14px',
            color: '#0F172A',
            paddingLeft: '8px',
            ...style
          }
        },
        items.map((item: any) =>
          createElement(
            'option',
            { key: item.value, value: item.value, style: { color: item.color || '#000' } },
            item.label
          )
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
});
