/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_PROGRAMS_QUERY = gql`
  query allPrograms {
    programs {
      id: documentId
      updated_at: updatedAt
      title
      slug
      summary
      status: programStatus
      body
      category
      published_at: publishedAt
      tags {
        title
        slug
      }
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
    }
  }
`;
const GET_ALL_FUNDING_QUERY = gql`
  query allGrants {
    grants {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      title
      slug
      summary
      body
      start
      end
      category
      published_at: publishedAt
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      tags {
        title
        slug
      }
    }
  }
`;

const GET_SINGLE_FUNDING_QUERY = gql`
  query singleGrant($slug: String!) {
    grants(filters: { slug: { eq: $slug } }) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      title
      slug
      summary
      body
      start
      end
      category
      published_at: publishedAt
      biographies {
        title: fullName
        slug
      }
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      programs {
        title
        slug
      }
      posts {
        title
        slug
      }
      biographies {
        title: fullName
        slug
      }
      tags {
        title
        slug
      }
    }
  }
`;

const GET_SINGLE_PROGRAM_QUERY = gql`
  query singleProgram($slug: String!) {
    programs(filters: { slug: { eq: $slug } }) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      title
      slug
      summary
      body
      category
      status: programStatus
      published_at: publishedAt
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      posts {
        title
        slug
      }

      tags {
        title
        slug
      }
    }
  }
`;

export {
  GET_SINGLE_FUNDING_QUERY,
  GET_ALL_PROGRAMS_QUERY,
  GET_ALL_FUNDING_QUERY,
  GET_SINGLE_PROGRAM_QUERY,
};
