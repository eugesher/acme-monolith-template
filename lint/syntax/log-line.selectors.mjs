const call =
  'CallExpression[callee.object.property.name="logger"][callee.property.name=/^(info|warn|error)$/]';
const message =
  'write the fields and the text of a log line where it is logged: an object literal and a string';

export const logLineSelectors = [
  {
    selector: `${call} > .arguments:first-child:not(ObjectExpression, Literal)`,
    message,
  },
  {
    selector: `${call} > .arguments:nth-child(2):not(Literal)`,
    message,
  },
  {
    selector: `${call} > ObjectExpression.arguments > SpreadElement`,
    message: 'name every field of a log line: a spread also logs the ones nobody chose',
  },
];
