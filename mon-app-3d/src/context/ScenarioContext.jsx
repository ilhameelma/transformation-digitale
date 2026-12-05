import React, { createContext, useState } from 'react';

export const ScenarioContext = createContext();

export function ScenarioProvider({ children }) {
    const [scenarioActif, setScenarioActif] = useState('actuel');
    const [rueFermee, setRueFermee] = useState(null);

    return (
        <ScenarioContext.Provider value={{ scenarioActif, setScenarioActif, rueFermee, setRueFermee }}>
            {children}
        </ScenarioContext.Provider>
    );
}