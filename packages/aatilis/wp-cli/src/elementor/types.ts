export interface ElementorNode {
  id: string;
  elType: string;
  widgetType?: string;
  isInner?: boolean;
  settings?: Record<string, unknown>;
  elements?: ElementorNode[];
}
