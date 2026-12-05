import { createContext, useContext } from 'react';

const noop = () => {};

const SidePanelCloseContext = createContext<() => void>(noop);

export const useCloseSidePanel = () => useContext(SidePanelCloseContext);

export default SidePanelCloseContext;
