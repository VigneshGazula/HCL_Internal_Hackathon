import React, { Suspense, lazy } from 'react';
import { CardVisual } from './CardVisual';
import type { Card3DProps } from './Card3D';

const LazyCard3D = lazy(() => import('./Card3D'));

export const Card3DWrapper: React.FC<Card3DProps> = (props) => {
  return (
    <Suspense
      fallback={
        <CardVisual
          tier={props.tier}
          cardNumber={props.cardNumber}
          holderName={props.holderName}
          expiry={props.expiry}
          limitUsd={props.limitUsd}
          className="mx-auto w-full max-w-[420px]"
        />
      }
    >
      <LazyCard3D {...props} />
    </Suspense>
  );
};
