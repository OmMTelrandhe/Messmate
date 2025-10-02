import React, { useState } from 'react';
import Modal from '../common/Modal';
import type { Mess } from '../../types';

interface AddMessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMess: (mess: Omit<Mess, 'id' | 'reviews' | 'ownerId'>) => Promise<void>;
}

const AddMessModal: React.FC<AddMessModalProps> = ({ isOpen, onClose, onAddMess }) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [oneTime, setOneTime] = useState('');
  const [twoTime, setTwoTime] = useState('');
  const [monthly, setMonthly] = useState('');
  const [googleMapsLink, setGoogleMapsLink] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setAddress('');
    setContact('');
    setOneTime('');
    setTwoTime('');
    setMonthly('');
    setGoogleMapsLink('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
        await onAddMess({
          name,
          address,
          contact,
          price: {
            oneTime: Number(oneTime),
            twoTime: Number(twoTime),
            monthly: Number(monthly),
          },
          googleMapsLink,
        });
        resetForm();
        onClose();
    } catch (error) {
        console.error("Failed to add mess:", error);
        alert("There was an error adding the mess. Please try again.");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add a New Mess Service">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Mess Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Address</label>
          <input type="text" value={address} onChange={e => setAddress(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Contact Number</label>
          <input type="text" value={contact} onChange={e => setContact(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Price (1-Time)</label>
              <input type="number" value={oneTime} onChange={e => setOneTime(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700">Price (2-Time)</label>
              <input type="number" value={twoTime} onChange={e => setTwoTime(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700">Price (Monthly)</label>
              <input type="number" value={monthly} onChange={e => setMonthly(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
            </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Google Maps Link</label>
          <input type="url" value={googleMapsLink} onChange={e => setGoogleMapsLink(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white text-gray-900" />
        </div>
        <button type="submit" disabled={isLoading} className="w-full py-2 px-4 bg-primary text-white font-semibold rounded-md hover:bg-primary-dark transition-colors disabled:bg-gray-400">
          {isLoading ? 'Adding...' : 'Add Mess'}
        </button>
      </form>
    </Modal>
  );
};

export default AddMessModal;
