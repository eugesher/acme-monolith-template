export const droppedPromiseSelectors = [
  {
    selector:
      'UnaryExpression[operator="void"]:not(Program > ExpressionStatement > UnaryExpression)',
    message: 'await the call: void drops its failure, and the caller goes on before it is done',
  },
];
