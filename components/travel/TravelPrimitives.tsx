import React from 'react';

type ClassValue = string | false | null | undefined;

export const cn = (...values: ClassValue[]) => values.filter(Boolean).join(' ');

export const TravelPage: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={cn('travel-shell min-h-screen travel-body px-4 py-6 md:px-6 md:py-8', className)}>
        <div className="mx-auto max-w-7xl">{children}</div>
    </div>
);

export const TravelHero: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <section className={cn('travel-hero overflow-hidden rounded-[34px] px-6 py-8 md:px-8 md:py-10', className)}>
        {children}
    </section>
);

export const TravelPanel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <section className={cn('travel-panel', className)}>{children}</section>
);

export const TravelPanelSoft: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <section className={cn('travel-panel-soft', className)}>{children}</section>
);

export const TravelMetric: React.FC<{
    label: string;
    value: React.ReactNode;
    detail?: React.ReactNode;
    className?: string;
}> = ({ label, value, detail, className }) => (
    <div className={cn('travel-panel-soft p-4', className)}>
        <div className="travel-label mb-2">{label}</div>
        <div className="travel-section-title text-xl md:text-2xl">{value}</div>
        {detail ? <div className="mt-2 text-sm font-medium text-slate-500">{detail}</div> : null}
    </div>
);

export const TravelStepBar: React.FC<{
    steps: Array<{ key: string; label: string }>;
    activeKey: string;
    className?: string;
}> = ({ steps, activeKey, className }) => {
    const activeIndex = steps.findIndex((step) => step.key === activeKey);

    return (
        <div className={cn('flex flex-wrap items-center gap-3', className)}>
            {steps.map((step, index) => {
                const isActive = index <= activeIndex;
                return (
                    <React.Fragment key={step.key}>
                        <div className={cn('travel-step', isActive && 'travel-step-active')}>
                            {index + 1}
                        </div>
                        <div className={cn('text-xs font-black uppercase tracking-[0.22em]', isActive ? 'text-slate-900' : 'text-slate-400')}>
                            {step.label}
                        </div>
                        {index < steps.length - 1 ? <div className="h-px w-6 bg-slate-200" /> : null}
                    </React.Fragment>
                );
            })}
        </div>
    );
};

export const TravelNotice: React.FC<{
    tone?: 'error' | 'info' | 'success';
    children: React.ReactNode;
    className?: string;
}> = ({ tone = 'info', children, className }) => {
    const toneClass =
        tone === 'error'
            ? 'border-red-200 bg-red-50 text-red-700'
            : tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-blue-200 bg-blue-50 text-blue-700';

    return <div className={cn('rounded-[22px] border px-4 py-3 text-sm font-semibold', toneClass, className)}>{children}</div>;
};

export const TravelEmptyState: React.FC<{
    title: string;
    body: string;
    action?: React.ReactNode;
}> = ({ title, body, action }) => (
    <TravelPanel className="px-8 py-14 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <span className="travel-section-title text-2xl">?</span>
        </div>
        <h3 className="travel-section-title text-2xl">{title}</h3>
        <p className="mx-auto mt-3 max-w-md text-sm font-medium text-slate-500">{body}</p>
        {action ? <div className="mt-6">{action}</div> : null}
    </TravelPanel>
);

export const TravelButton: React.FC<{
    children: React.ReactNode;
    onClick?: () => void;
    variant?: 'primary' | 'secondary' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
}> = ({ children, onClick, variant = 'primary', size = 'md', className, disabled, type = 'button' }) => {
    const variantClasses = {
        primary: 'travel-cta text-white',
        secondary: 'travel-cta-secondary',
        outline: 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
    };
    
    const sizeClasses = {
        sm: 'px-4 py-2 text-xs',
        md: 'px-5 py-3 text-sm',
        lg: 'px-8 py-4 text-base'
    };

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'rounded-full font-black uppercase tracking-[0.2em] transition-all disabled:opacity-50',
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
        >
            {children}
        </button>
    );
};

export const TravelCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={cn('travel-panel', className)}>{children}</div>
);
