import { jsx as _jsx } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "@/lib/utils";
const Tabs = ({ value, onValueChange, children }) => {
    const [current, setCurrent] = React.useState(value);
    React.useEffect(() => {
        if (onValueChange)
            onValueChange(current);
    }, [current]);
    return _jsx("div", { children: React.Children.map(children, child => React.cloneElement(child, { current, setCurrent })) });
};
const TabsList = ({ children }) => (_jsx("div", { className: "flex gap-2 rounded-xl bg-slate-100 p-2", children: children }));
const TabsTrigger = ({ value, current, setCurrent, children }) => (_jsx("button", { className: cn("px-4 py-2 rounded-lg text-sm font-medium", value === current ? "bg-white text-brand shadow" : "text-slate-500 hover:text-slate-700"), onClick: () => setCurrent(value), children: children }));
const TabsContent = ({ value, current, children }) => current === value ? _jsx("div", { children: children }) : null;
export { Tabs, TabsList, TabsTrigger, TabsContent };
