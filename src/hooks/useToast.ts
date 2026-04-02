import { useToastContext } from '@/src/store/ToastContext';

export function useToast() {
    return useToastContext();
}
