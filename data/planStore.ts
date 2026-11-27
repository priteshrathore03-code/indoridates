import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebaseConfig";

export type PlanStatus = "open" | "matched";
export type PlanKind = "individual" | "group";

export type PlanMember = {
  uid: string;
  name: string;
  photo: string;
};

export type PlanType = {
  id?: string;
  title: string;
  time: string;
  brief: string;
  planType?: PlanKind;
  maxParticipants?: number;
  acceptedMembers?: PlanMember[];
  visibleTo?: "male" | "female" | "everyone" | "verified";
  createdBy: string;
  createdByGender?: "male" | "female";
  createdByName?: string;
  createdByPhoto?: string;
  requests: PlanMember[];
  accepted: string;
  status: PlanStatus;
  createdAt: number;
  latitude?: number;
  longitude?: number;
};

const plansCollection = collection(db, "plans");

export const addPlan = async (plan: Omit<PlanType, "id">) => {
  await addDoc(plansCollection, plan);
};

export const listenPlans = (callback: (plans: PlanType[]) => void) => {
  return onSnapshot(plansCollection, (snapshot) => {
    const plans: PlanType[] = [];

    snapshot.forEach((docItem) => {
      const data = docItem.data() as PlanType;

      plans.push({
        id: docItem.id,
        title: data.title,
        time: data.time,
        brief: data.brief,
        planType: data.planType || "individual",
        maxParticipants: data.maxParticipants,
        acceptedMembers: data.acceptedMembers || [],
        createdBy: data.createdBy,
        createdByGender: data.createdByGender,
        createdByName: data.createdByName,
        createdByPhoto: data.createdByPhoto,
        latitude: data.latitude,
        longitude: data.longitude,
        requests: data.requests || [],
        accepted: data.accepted || "",
        status: data.status || "open",
        createdAt: data.createdAt,
        visibleTo: data.visibleTo || "male",
      });
    });

    callback(plans);
  });
};

export const updatePlan = async (id: string, data: Partial<PlanType>) => {
  const planRef = doc(db, "plans", id);
  await updateDoc(planRef, data);
};

export const acceptGroupEventRequests = async (
  planId: string,
  selectedMembers: PlanMember[],
) => {
  const planRef = doc(db, "plans", planId);
  const roomRef = doc(db, "chatRooms", `group_${planId}`);

  return runTransaction(db, async (transaction) => {
    const planSnap = await transaction.get(planRef);

    if (!planSnap.exists()) {
      throw new Error("This Group Event is no longer available.");
    }

    const plan = planSnap.data();

    if (plan.planType !== "group" || plan.status !== "open") {
      throw new Error("This is not an open Group Event.");
    }

    const existingMembers: PlanMember[] = plan.acceptedMembers || [];
    const existingIds = new Set(existingMembers.map((member) => member.uid));
    const requestedIds = new Set(
      (plan.requests || []).map((member: PlanMember) => member.uid),
    );

    const uniqueSelected = selectedMembers.filter(
      (member, index, list) =>
        requestedIds.has(member.uid) &&
        !existingIds.has(member.uid) &&
        list.findIndex((item) => item.uid === member.uid) === index,
    );

    if (uniqueSelected.length === 0) {
      throw new Error("Select at least one new interested member.");
    }

    const maxAcceptedMembers = Math.max(
      1,
      Number(plan.maxParticipants || 6) - 1,
    );

    const allAccepted = [...existingMembers, ...uniqueSelected];

    if (allAccepted.length > maxAcceptedMembers) {
      throw new Error(
        `Only ${maxAcceptedMembers - existingMembers.length} more member(s) can be accepted.`,
      );
    }

    const roomSnap = await transaction.get(roomRef);
    const roomData: Record<string, unknown> = {
      users: [plan.createdBy, ...allAccepted.map((member) => member.uid)],
      type: "group",
      groupName: plan.title,
      planId,
      createdBy: plan.createdBy,
      updatedAt: serverTimestamp(),
    };

    if (!roomSnap.exists()) {
      roomData.createdAt = serverTimestamp();
      roomData.lastMessage = null;
    }

    transaction.set(roomRef, roomData, { merge: true });

    const isFull = allAccepted.length >= maxAcceptedMembers;

    if (isFull) {
      transaction.delete(planRef);
    } else {
      transaction.update(planRef, {
        acceptedMembers: allAccepted,
      });
    }

    return {
      acceptedMembers: uniqueSelected,
      allAcceptedMembers: allAccepted,
      isFull,
      roomId: `group_${planId}`,
    };
  });
};

export const deletePlan = async (id: string) => {
  const planRef = doc(db, "plans", id);
  await deleteDoc(planRef);
};
