"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Search,
  Blocks,
  FileQuestion,
  ShieldCheck,
  UserCheck,
  Package,
} from "lucide-react";
import type { AgentStatus } from "@/lib/schema";

interface AgentNode {
  id: string;
  name: string;
  icon: React.ReactNode;
  status: "idle" | "active" | "completed" | "waiting" | "error";
}

interface AgentFlowProps {
  currentAgent: AgentStatus;
}

const AGENT_DEFINITIONS: {
  id: string;
  name: string;
  icon: React.ReactNode;
  matchStatuses: AgentStatus[];
}[] = [
  {
    id: "researcher",
    name: "Researcher",
    icon: <Search size={22} />,
    matchStatuses: ["researching"],
  },
  {
    id: "architect",
    name: "Architect",
    icon: <Blocks size={22} />,
    matchStatuses: ["structuring"],
  },
  {
    id: "quizBuilder",
    name: "Quiz Builder",
    icon: <FileQuestion size={22} />,
    matchStatuses: ["generating_quiz"],
  },
  {
    id: "validator",
    name: "Validator",
    icon: <ShieldCheck size={22} />,
    matchStatuses: ["validating"],
  },
  {
    id: "approvalGate",
    name: "Approval",
    icon: <UserCheck size={22} />,
    matchStatuses: ["awaiting_approval"],
  },
  {
    id: "finalizer",
    name: "Finalizer",
    icon: <Package size={22} />,
    matchStatuses: ["finalizing"],
  },
];

const STATUS_ORDER: AgentStatus[] = [
  "researching",
  "structuring",
  "generating_quiz",
  "validating",
  "awaiting_approval",
  "finalizing",
  "complete",
];

function getNodeStatus(
  agentDef: (typeof AGENT_DEFINITIONS)[0],
  currentAgent: AgentStatus
): AgentNode["status"] {
  if (currentAgent === "error") return "error";
  if (currentAgent === "idle") return "idle";

  const currentIndex = STATUS_ORDER.indexOf(currentAgent);
  const nodeIndex = AGENT_DEFINITIONS.findIndex(
    (d) => d.id === agentDef.id
  );

  // Map each agent definition to its corresponding status index
  const nodeStatusIndex = (() => {
    switch (agentDef.id) {
      case "researcher":
        return 0;
      case "architect":
        return 1;
      case "quizBuilder":
        return 2;
      case "validator":
        return 3;
      case "approvalGate":
        return 4;
      case "finalizer":
        return 5;
      default:
        return -1;
    }
  })();

  if (agentDef.matchStatuses.includes(currentAgent)) {
    return currentAgent === "awaiting_approval" ? "waiting" : "active";
  }

  if (currentAgent === "complete") {
    return "completed";
  }

  if (currentIndex > nodeStatusIndex) {
    return "completed";
  }

  return "idle";
}

function getConnectorStatus(
  nodeIndex: number,
  currentAgent: AgentStatus
): "idle" | "active" | "completed" {
  if (currentAgent === "idle") return "idle";
  if (currentAgent === "complete") return "completed";

  const currentStatusIndex = STATUS_ORDER.indexOf(currentAgent);

  if (currentStatusIndex > nodeIndex) return "completed";
  if (currentStatusIndex === nodeIndex) return "active";
  return "idle";
}

export default function AgentFlow({ currentAgent }: AgentFlowProps) {
  const nodes = AGENT_DEFINITIONS.map((def) => ({
    ...def,
    status: getNodeStatus(def, currentAgent),
  }));

  return (
    <div className="agent-flow-container">
      {nodes.map((node, index) => (
        <React.Fragment key={node.id}>
          <motion.div
            className={`agent-node ${node.status}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.4,
              delay: index * 0.08,
              ease: [0.25, 0.46, 0.45, 0.94],
            }}
          >
            <motion.div
              className="agent-node-icon"
              animate={
                node.status === "active"
                  ? {
                      scale: [1, 1.08, 1],
                    }
                  : {}
              }
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {node.icon}
            </motion.div>
            <span className="agent-node-name">{node.name}</span>
            <span className="agent-node-status">
              {node.status === "active" && (
                <>
                  Processing
                  <span className="loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </span>
                </>
              )}
              {node.status === "completed" && "✓ Done"}
              {node.status === "waiting" && "⏸ Waiting"}
              {node.status === "idle" && "Pending"}
              {node.status === "error" && "⚠ Error"}
            </span>
          </motion.div>

          {index < nodes.length - 1 && (
            <div className="agent-connector">
              <div
                className={`agent-connector-line ${getConnectorStatus(index, currentAgent)}`}
              />
              <div
                className={`agent-connector-arrow ${getConnectorStatus(index, currentAgent)}`}
              />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
