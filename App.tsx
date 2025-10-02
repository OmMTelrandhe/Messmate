import React, { useState, useMemo, useEffect } from "react";
import type { Mess, Review, User } from "./types";
import { ModalType } from "./types";
import Header from "./components/Header";
import MessCard from "./components/MessCard";
import LoginModal from "./components/modals/LoginModal";
import AddMessModal from "./components/modals/AddMessModal";
import MessDetailModal from "./components/modals/MessDetailModal";
// Use Firebase v9 modular imports
import {
  getFirestore,
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  getDocs,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";
import { app } from "./firebase";

const db = getFirestore(app);
const auth = getAuth(app);

const getAverageRating = (mess: Mess): number => {
  if (!mess.reviews || mess.reviews.length === 0) return 0;
  const total = mess.reviews.reduce((sum, review) => sum + review.rating, 0);
  return total / mess.reviews.length;
};

export default function App() {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>(ModalType.NONE);
  const [selectedMess, setSelectedMess] = useState<Mess | null>(null);
  const [loginRedirectAction, setLoginRedirectAction] =
    useState<ModalType | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterRating, setFilterRating] = useState(0);
  const [filterPrice, setFilterPrice] = useState(Infinity);
  const [sortBy, setSortBy] = useState<"rating" | "price">("rating");

  // Effect to listen for Auth changes
  useEffect(() => {
    // Use v9 onAuthStateChanged
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser({
          uid: user.uid,
          name: user.displayName,
          email: user.email,
        });
      } else {
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Effect to fetch messes from Firestore
  useEffect(() => {
    setIsLoading(true);
    // Use v9 query and onSnapshot
    const messesCollectionRef = collection(db, "messes");
    const q = query(messesCollectionRef, orderBy("name"));
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
      const messesData = await Promise.all(
        querySnapshot.docs.map(async (messDoc) => {
          const messData = messDoc.data();
          const mess: Mess = {
            id: messDoc.id,
            name: messData.name,
            address: messData.address,
            contact: messData.contact,
            price: messData.price,
            googleMapsLink: messData.googleMapsLink,
            ownerId: messData.ownerId,
            reviews: [],
          };
          // Fetch reviews subcollection for each mess
          const reviewsCollectionRef = collection(
            db,
            "messes",
            messDoc.id,
            "reviews"
          );
          const reviewsQuery = query(
            reviewsCollectionRef,
            orderBy("date", "desc")
          );
          const reviewsSnapshot = await getDocs(reviewsQuery);
          mess.reviews = reviewsSnapshot.docs.map((reviewDoc) => {
            const data = reviewDoc.data();
            return {
              id: reviewDoc.id,
              author: data.author,
              authorId: data.authorId,
              rating: data.rating,
              comment: data.comment,
              date:
                data.date?.toDate().toISOString() || new Date().toISOString(),
            } as Review;
          });
          return mess;
        })
      );
      setMesses(messesData);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLoginSuccess = () => {
    if (loginRedirectAction) {
      setActiveModal(loginRedirectAction);
      setLoginRedirectAction(null);
    } else {
      setActiveModal(ModalType.NONE);
    }
  };

  useEffect(() => {
    if (currentUser && activeModal === ModalType.LOGIN) {
      handleLoginSuccess();
    }
  }, [currentUser, activeModal]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  const handleAddMess = async (
    newMessData: Omit<Mess, "id" | "reviews" | "ownerId">
  ) => {
    if (!currentUser) throw new Error("User must be logged in to add a mess.");
    const messesCollectionRef = collection(db, "messes");
    await addDoc(messesCollectionRef, {
      ...newMessData,
      ownerId: currentUser.uid,
      createdAt: serverTimestamp(),
    });
    setActiveModal(ModalType.NONE);
  };

  const handleAddReview = async (
    messId: string,
    newReviewData: Omit<Review, "id" | "date" | "author" | "authorId">
  ) => {
    if (!currentUser)
      throw new Error("User must be logged in to add a review.");
    const reviewsCollectionRef = collection(db, "messes", messId, "reviews");
    await addDoc(reviewsCollectionRef, {
      ...newReviewData,
      author: currentUser.name || "Anonymous",
      authorId: currentUser.uid,
      date: serverTimestamp(),
    });
  };

  const handleViewDetails = (mess: Mess) => {
    setSelectedMess(mess);
    openModal(ModalType.MESS_DETAIL);
  };

  const openModal = (type: ModalType) => setActiveModal(type);
  const closeModal = () => {
    setActiveModal(ModalType.NONE);
    setSelectedMess(null);
    setLoginRedirectAction(null);
  };

  const handleAddMessClick = () => {
    if (currentUser) {
      openModal(ModalType.ADD_MESS);
    } else {
      setLoginRedirectAction(ModalType.ADD_MESS);
      openModal(ModalType.LOGIN);
    }
  };

  const filteredAndSortedMesses = useMemo(() => {
    return messes
      .filter((mess) => {
        const avgRating = getAverageRating(mess);
        const monthlyPrice =
          mess.price && mess.price.monthly ? mess.price.monthly : Infinity;
        return (
          (mess.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            mess.address.toLowerCase().includes(searchTerm.toLowerCase())) &&
          avgRating >= filterRating &&
          monthlyPrice <= filterPrice
        );
      })
      .sort((a, b) => {
        if (sortBy === "rating")
          return getAverageRating(b) - getAverageRating(a);
        if (sortBy === "price") {
          const aPrice =
            a.price && a.price.monthly ? a.price.monthly : Infinity;
          const bPrice =
            b.price && b.price.monthly ? b.price.monthly : Infinity;
          return aPrice - bPrice;
        }
        return 0;
      });
  }, [messes, searchTerm, filterRating, filterPrice, sortBy]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col">
      <Header
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddMessClick={handleAddMessClick}
        onLoginClick={() => openModal(ModalType.LOGIN)}
        onLogoutClick={handleLogout}
        currentUser={currentUser}
      />

      <main className="container mx-auto p-4 md:p-8 flex-grow w-full">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1 lg:sticky lg:top-24 self-start">
            <div className="bg-white p-6 rounded-xl shadow-md">
              <h2 className="text-xl font-bold text-brand-dark mb-4">
                Filter & Sort
              </h2>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="filter-rating"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Minimum Rating
                  </label>
                  <select
                    id="filter-rating"
                    onChange={(e) => setFilterRating(Number(e.target.value))}
                    value={filterRating}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:ring-primary focus:border-primary text-gray-900"
                  >
                    <option value={0}>All Ratings</option>
                    <option value={4}>4 Stars & Up</option>
                    <option value={3}>3 Stars & Up</option>
                    <option value={2}>2 Stars & Up</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="filter-price"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Max Monthly Price
                  </label>
                  <select
                    id="filter-price"
                    onChange={(e) => setFilterPrice(Number(e.target.value))}
                    value={filterPrice}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:ring-primary focus:border-primary text-gray-900"
                  >
                    <option value={Infinity}>Any Price</option>
                    <option value={3000}>Under ₹3000</option>
                    <option value={3500}>Under ₹3500</option>
                    <option value={4000}>Under ₹4000</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="sort-by"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Sort By
                  </label>
                  <select
                    id="sort-by"
                    onChange={(e) => setSortBy(e.target.value as any)}
                    value={sortBy}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:ring-primary focus:border-primary text-gray-900"
                  >
                    <option value="rating">Rating</option>
                    <option value="price">Price</option>
                  </select>
                </div>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="text-center col-span-full py-16">
                <div role="status" className="flex justify-center items-center">
                  <svg
                    aria-hidden="true"
                    className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-primary"
                    viewBox="0 0 100 101"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                      fill="currentColor"
                    />
                    <path
                      d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0492C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                      fill="currentFill"
                    />
                  </svg>
                  <span className="sr-only">Loading...</span>
                </div>
                <p className="text-xl text-gray-500 mt-4">Loading messes...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                  {filteredAndSortedMesses.map((mess) => (
                    <MessCard
                      key={mess.id}
                      mess={mess}
                      onViewDetails={handleViewDetails}
                    />
                  ))}
                </div>
                {filteredAndSortedMesses.length === 0 && (
                  <div className="text-center col-span-full py-16">
                    <p className="text-xl text-gray-500">
                      No messes found matching your criteria.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-white py-6 border-t">
        <div className="container mx-auto text-center text-gray-500">
          <p>
            &copy; {new Date().getFullYear()} MessMate. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Modals */}
      <LoginModal
        isOpen={activeModal === ModalType.LOGIN}
        onClose={closeModal}
      />
      <AddMessModal
        isOpen={activeModal === ModalType.ADD_MESS}
        onClose={closeModal}
        onAddMess={handleAddMess}
      />
      <MessDetailModal
        isOpen={activeModal === ModalType.MESS_DETAIL}
        onClose={closeModal}
        mess={selectedMess}
        currentUser={currentUser}
        onAddReview={handleAddReview}
      />
    </div>
  );
}
