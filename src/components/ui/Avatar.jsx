import { avatarTone, cn, initials } from '../../utils/helpers';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-24 w-24 text-3xl',
};

export default function Avatar({ firstName = '', lastName = '', size = 'md', className }) {
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full font-semibold', avatarTone(`${lastName}${firstName}`), SIZES[size], className)}
      aria-hidden="true"
    >
      {initials(firstName, lastName)}
    </span>
  );
}
