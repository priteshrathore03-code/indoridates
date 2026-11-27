import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebaseConfig";

// Existing private chat ID remains unchanged.
const generateRoomId = (uid1: string, uid2: string) => {
  return [uid1, uid2].sort().join("_");
};

export const createChatRoom = async (uid1: string, uid2: string) => {
  try {
    const roomId = generateRoomId(uid1, uid2);
    const roomRef = doc(db, "chatRooms", roomId);
    const roomSnap = await getDoc(roomRef);

    if (!roomSnap.exists()) {
      await setDoc(roomRef, {
        users: [uid1, uid2],
        type: "private",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastMessage: null,
      });
    } else {
      await setDoc(
        roomRef,
        { updatedAt: serverTimestamp() },
        { merge: true },
      );
    }

    return roomId;
  } catch (error) {
    console.log("CHAT CREATE ERROR:", error);
    throw error;
  }
};

// One stable group room for each Group Event.
export const createGroupChatRoom = async (
  planId: string,
  groupName: string,
  memberUids: string[],
  createdBy: string,
) => {
  try {
    const users = Array.from(new Set([createdBy, ...memberUids])).filter(Boolean);

    if (users.length < 2) {
      throw new Error("A group requires the creator and at least one member.");
    }

    const roomId = `group_${planId}`;
    const roomRef = doc(db, "chatRooms", roomId);
    const roomSnap = await getDoc(roomRef);

    const roomData = {
      users,
      type: "group",
      groupName,
      planId,
      createdBy,
      updatedAt: serverTimestamp(),
    };

    if (!roomSnap.exists()) {
      await setDoc(roomRef, {
        ...roomData,
        createdAt: serverTimestamp(),
        lastMessage: null,
      });
    } else {
      await setDoc(roomRef, roomData, { merge: true });
    }

    return roomId;
  } catch (error) {
    console.log("GROUP CHAT CREATE ERROR:", error);
    throw error;
  }
};
