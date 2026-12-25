export const primitiveDependencySelectors = [
  {
    selector:
      'ClassDeclaration:not([superClass]) MethodDefinition[kind="constructor"] TSParameterProperty TSTypeAnnotation > :matches(TSStringKeyword, TSNumberKeyword, TSBooleanKeyword)',
    message:
      'a case takes ports, cases, services and policies: a setting comes in the command or stays in its adapter',
  },
];
