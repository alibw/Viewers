import React from 'react';
import rtiLogo from '../../../../assets/images/RTI-Logo.png';

export default function RTILogo({ className }: { className?: string }) {
  return (
    <img
      src={rtiLogo}
      alt="RTI"
      className={className}
    />
  );
}
