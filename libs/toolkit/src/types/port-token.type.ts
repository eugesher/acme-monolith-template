export type PortToken<TPort> = symbol & { readonly port?: (port: TPort) => TPort };
